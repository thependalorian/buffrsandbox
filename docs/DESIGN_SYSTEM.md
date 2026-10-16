---
status: canonical
owner: Frontend owner
last_reviewed: 2026-10-14
supersedes: docs/design-system.md (renamed), docs/design/component-register.md (kept as appendix)
superseded_by:
---

# Buffr Sandbox Design System

## Canon index

| Topic | Where |
|---|---|
| Tokens, typography, colour | Section 1 and `brand/tokens.css` (the source of values) |
| Component library | Section 2; primitives in `apps/web/components/ui.tsx`; register `docs/design/component-register.md` (16 of 27 primitives exist and are in use, gap G-009) |
| Layout archetypes | Section 5 and `apps/web/components/layouts/` (PipelineBoard, ResourceCardGrid, SignalRail, StatusStrip) |
| Journeys | `docs/UX_FLOWS.md` is canonical; section 4 below is superseded history |
| Navigation | Section 3 |
| Regulator and rail representation rules | Sections 4a, 4b; explainable AI 4c |
| Standing rules and backlog | Sections 7, 8 |

## Screen inventory (console, `apps/web/app/(console)/`, 2026-10-14)

access-requests, apply, atm, audit, consents, credentials, data, digital-id, digital-trust, dispute, dlt, dpi-journey, economics, infrastructure, institutions, ledger, lifecycle, liquidity, marketplace, ml, namqr, notifications, nps, nps-roadmap, observation, platform-admin, policy, regulatory-status, risk, tokenisation, tpp, workspaces (32 route folders) plus the console home. Marketing site (`apps/marketing/app/`): home, apply, eligibility, how-it-works, for banks, innovators, regulators and vendors, open-banking, partners, news, success-stories, reglens, resources, sandbox, privacy, terms. A screen is added to this list in the same change that adds it.

## Accessibility rules

WCAG 2.2 AA is the target; no accessibility audit has run (gap G-004). Rules now: every control reachable and operable by keyboard with a visible focus ring; contrast of text and interface boundaries meets AA in both themes; status is never colour alone (icon or text label); form fields have programmatic labels and inline error text tied by `aria-describedby`; tables have headers and captions; live regions announce status changes; motion respects `prefers-reduced-motion`; targets are at least 44 by 44 CSS pixels on touch. An axe run over `apps/web` and `apps/marketing` joins `ci:static` when G-004 closes.

## Copy rules

All user-facing strings live in `lib/copy/` modules (centralised, not on pages). No emojis. No phase-number, backlog-id or teaser-flag language; name the domain. Never say a participant is licensed, approved to operate or certified; exit produces evidence. Regulator-facing text states what the platform recorded and who decided, never that the platform decided. No snake_case codes shown raw to users (`guard:copy`). Errors say what happened and what to do next.

## Responsive behaviour

Mobile first. Breakpoints and spacing come from `brand/tokens.css`. Navigation collapses to a drawer on narrow widths; tables become stacked cards or scroll inside their container without page-level horizontal scroll; the Observation Deck keeps the status strip and signal rail visible by stacking rather than hiding; the 16px side gutter holds at every width.

---

---

## 1. Foundations (Phase 0 decisions, made fresh, not inherited by default)


### 1.1 Two visual systems, one brand

| Surface | Visual identity | Why it's different |
|---|---|---|
| **Console** (`apps/web`) | White/near-black neutrals, single blue accent (`--buffr-sandbox-blue` `#1a63e6`), border-forward panels, pill CTAs | Operator tool for regulators/banks/fintechs doing real, auditable work — precision and restraint read as trustworthy; a loud UI would read as untrustworthy in this domain |
| **Marketing** (`apps/marketing`) | Same blue accent, same type system, long-scroll editorial layout, schematic illustrations (no photography) | Persuade mode for the same audience — must not fork the visual language from the product it's selling, or the pitch reads as disconnected from the thing being pitched |

**Decision — keep `--buffr-sandbox-blue` as the console/marketing accent.** Reasoning: this is a regulatory product (BoN/NAMFISA/CRAN-facing); blue is the least contestable "institutional trust" hue in this domain and the existing value (`#1a63e6`) already meets contrast requirements against both white and near-black surfaces. Replacing it would be change for its own sake with no user-facing problem to solve. Kept deliberately, not by default.


### 1.2 Typography
- **Display**: DM Sans — headlines, page titles, KPI values, HQ event/team names
- **Mono**: IBM Plex Mono — technical labels, section eyebrows, table headers, code blocks, HQ scoreboards/timers/status chrome
- Tabular numerals (`font-variant-numeric: tabular-nums`) on every KPI value, data-table numeric cell, and HQ score/timer — numbers must align, always.

### 1.3 Color system
**Console/Marketing (shared brand tokens):**
- One accent: `--buffr-sandbox-blue`
- Neutrals: `--buffr-black`, `--buffr-muted`, `--buffr-surface`, `--buffr-surface-muted`, `--buffr-surface-elevated`
- Semantic states: `--buffr-success` / `--buffr-warning` / `--buffr-danger` / `--buffr-info`, each with a `-soft` background and `-border` variant
- Never introduce a second decorative accent hue. If a new state needs color, reuse an existing semantic token.


### 1.4 Spacing, radius, elevation
**Decision — keep the existing `--buffr-space-*` scale and radius tiers; keep console border-forward, make HQ explicitly shadow-forward.** Reasoning: the spacing scale and radius tiers are already systematic (no evidence of ad-hoc pixel values in the surfaces read for this pass) — redefining working, unabused primitives would be churn without a stated problem. What was under-specified is *shape language per surface*, which this pass now locks:
- Spacing scale: `--buffr-space-1` through `--buffr-space-8`, used exclusively — no raw px margins/padding in new component CSS.

### 1.5 Signature hierarchy device (the one repeatable "this is the important one" signal)
**Decision — the accent-stripe is the sole hierarchy device, used identically everywhere. The previous doc listed three competing devices (stripe, eyebrow, "dark priority tiles"); that is not one signature, it is three, which means no single one reads as "the" signal. This pass retires "dark priority tiles" as a hierarchy device** (a near-black home-page tile treatment is now just the console home page's own visual choice, not a general pattern other pages are expected to imitate) **and demotes the section eyebrow to a labeling/orientation convention, not a hierarchy device** (it tells you *where* you are, not *what matters most on this screen*).

The one hierarchy device, used identically on every console, marketing, and — via its own token set — HQ page:
- Section eyebrow (mono, uppercase, accent-colored label above page content) remains, but as orientation only — it may appear on every page without diluting the hierarchy device, because its job is different.

### 1.6 Component shape language
**Decision, stated explicitly (was previously implicit):**
- **Console/Marketing — border-forward, rounded-rect, pill controls.** Panels and tables use a 1px border as the primary separating device (`--buffr-radius-panel`, 16px corners); buttons/badges/nav pills use full pill radius (`--buffr-radius-pill`). Rationale: a regulator/bank audience reads bordered, flat panels as "inspectable" — nothing is hidden behind an ambiguous shadow; pill controls keep interactive affordances visually distinct from static bordered content.

---

### 1.7 The workspace compute shell — a deliberate, scoped exception
VDI, IDE, Notebook, and Console/terminal (Section 2.2a) are the one place in this system that breaks from console's light, border-forward, near-black-on-white register. This is intentional, not drift: developer-tool surfaces read as credible to the banks/fintechs using them specifically because they match the near-universal dark, monospace-forward convention of real dev tools (VS Code, Jupyter, iTerm, Postman/Insomnia, remote-desktop clients). Forcing them into the same light institutional chrome as the rest of console would make the platform feel like a toy sandbox, not a real testing environment. This does not violate the one-accent-per-surface rule (Section 1.1/1.3) — it is a contained sub-register using new `--workspace-*` tokens, not a second brand accent, and it stays inside `apps/web`'s workspace panes only; it must never bleed into any other console page.

- **VDI** (`VdiSessionPane`) — categorically different from the other four: a streamed pixel surface (the sandbox's provisioned test environment rendered as a window inside the console), not a content/code pane. It gets a bordered "device frame": a title bar showing the workspace/session name plus a live connection-state indicator (same `StatusBadge` semantics as Console's session indicator), with session controls (disconnect, fullscreen, restart) living in that title bar, not floating over the stream. The frame sits on `--workspace-void` like its siblings so switching tabs between VDI and the other four modes doesn't jar. This is the pane most likely to be backend-dependent and not live yet (real VDI compute is a `docs/PRD.md` "not yet built" item, same `workspace-service` `endpoint_url`-placeholder gap as the other modes) — it needs a real `EmptyState` treatment ("Provisioning session…" / "Session ended" / "Connect") rather than a blank frame, never a faked live stream.

- **IDE** (`CodeEditorPane`): file tree renders on `--workspace-void-raised` (slightly lighter than the base void); the active file tab gets the system's one signature hierarchy device — an accent-stripe — using `--workspace-accent-stripe` (`--buffr-sandbox-blue` at reduced opacity), so this pane still visibly ties back to console rather than reading as a fully foreign surface. Syntax highlighting uses a fixed, named 4-role palette: `--workspace-syntax-keyword`, `--workspace-syntax-string`, `--workspace-syntax-comment`, `--workspace-syntax-function` — no other syntax colors are introduced ad hoc. Gutter errors use `--buffr-danger` (the existing semantic token, not a new one). **Structural layout** (researched against the survey of mainstream Python IDEs/editors at https://www.netguru.com/blog/top-python-ides — PyCharm, VS Code, Spyder, Atom, Sublime, IDLE, Thonny, Wing, PyDev, Vim, Eric): the article itself is feature-focused rather than a layout spec, so the converging structural pattern below is drawn from these tools' well-established, shared UI conventions rather than quoted from the piece. Nearly all of them converge on the same shape regardless of individual feature set: a narrow fixed-width file tree/project explorer on the left (~200px, well under a third of pane width), a horizontal open-file tab strip sitting directly above the editor (not beside it), a persistent run/debug control rather than one buried in a menu, a left-edge gutter carrying both line numbers and inline error/lint markers in the same column, and an output/console/terminal panel docked along the full width of the bottom (never the side). `CodeEditorPane` reproduces exactly this shape: a static, clearly-labeled illustrative file list (`client.py`, `test_ais.py`, `README.md` — labeled "no files exist on a real filesystem yet"), one open placeholder tab, a hand-tokenized illustrative Python snippet calling this platform's real `GET /accounts` AIS endpoint (`apps/ais-service`, reached via the gateway at `/ais/accounts`), a gutter with one illustrative error-marker line (`--buffr-danger`, tooltip states it is not a live lint result), and a disabled "Run (preview)" control feeding a bottom output pane explicitly labeled "Preview only — not executed." Reused `.env-viewport`-style titlebar treatment was considered but skipped here because `WorkspaceShell`'s own header (workspace id, status, mode tabs) already supplies that outer chrome — nesting a second titlebar bezel inside it would be redundant double-framing; `CodeEditorPane`'s own file-tab strip fills that role instead, matching the bezel's visual grammar (mono type, muted-to-full-contrast text) without duplicating its frame. All of this renders only when `ready` is true; `ready=false` still renders the unchanged `ComputeNotProvisioned` empty state. `/workspaces`' IDE tab keeps that honest `ready={false}` gate for the real workspace shell and adds a separately labeled "Preview: the IDE shell's structural design" disclosure below it (`ready` true) so the built component isn't dead code, without implying the real per-workspace IDE is live.
- **Notebook** (`NotebookCellList`): code cells use the same dark treatment as IDE. Markdown cells switch to light/console-standard typography (DM Sans, normal console text color) — the contrast between cell types is itself the signal that distinguishes prose from code, not a redundant label.
- **Console/terminal** (`TerminalConsole`): monospace only — no display font ever appears in this pane. A caret marks the input line. Output history renders in `--workspace-text-muted`; full-contrast `--workspace-text` is reserved for what the user typed and the current output only — past scrollback recedes. The connection/session-state indicator reuses `StatusBadge`'s existing success/warning/danger semantics; it never invents a new status language.
- **Playground** (`ApiPlaygroundPanel`): lighter, hybrid — this is a request/response form, not a code surface, so it stays on console's normal light chrome. HTTP methods map to existing semantic tokens by meaning rather than four arbitrary new hues: destructive methods (`DELETE`, and `PUT` when replacing) lean `--buffr-danger`-adjacent, safe reads (`GET`) lean `--buffr-info`-adjacent, `POST` uses the primary accent. Response status codes reuse `--buffr-success`/`--buffr-warning`/`--buffr-danger` directly for 2xx/4xx/5xx — the one place in this system where the existing semantic set already solves the problem outright; no new color decision is needed there.
- **Motion**: minimal, on purpose — a caret blink and a subtle run-button pulse while executing are the only two motion moments across all four panes. No page-transition flourishes inside the workspace shell; a developer tool should feel immediate, not decorated.

## 2. Component Inventory

### 2.1 Core primitives (already built — `ui.tsx`)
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

### 2.2 Newer layout primitives (already built, batch 1)
| Component | Job |
|---|---|
| `.master-detail` | List pane + sticky detail pane, selection-driven (used on `lifecycle`, `marketplace`) |
| `.resource-card-grid` / `.resource-card` | Fleet-of-live-things grid with tone borders (status-glowing) |
| `.pipeline-board` / `.pipeline-column` / `.pipeline-card` | Kanban-style staged pipeline view |
| `.signal-rail-layout` / `.signal-rail` | Persistent watched-signal rail + canvas (used on `observation`) |

### 2.2a Workspace compute shell (new, Phase 2/3 — `/workspaces`)
Visual treatment for every component below: Section 1.7.
A sandbox compute/workspace environment needs five distinct working modes, tab-switched within one shell using the existing `Tabs` primitive as the mode switcher — not five separate pages, not a generic panel. **Backend-dependency status (updated 2026-09-16 — corrects a stale caveat):** VDI compute is now real. `apps/workspace-service/src/main.ts` uses `dockerode` against the Docker Engine API to launch a genuine `codercom/code-server` (VS Code-in-browser) container per workspace, with real lifecycle control (pause/resume/destroy via `docker stop`/`remove`); `container_id`/`host_port` (migration `0074_workspace_compute_and_org_export.sql`) back this, and `endpoint_url` becomes a real reachable URL on success — the VDI tab renders a live `<iframe>` to it. IDE and Console remain intentionally inert shell-only states (no editor/terminal library is even a dependency) and Notebook is limited to one fixed pipeline (`ml-sandbox-service`'s `credit-risk-basic`), not arbitrary code — those three stay honest "not yet available"/"fixed pipeline only" states. The still-open question is scaling past the current single-host Docker-socket model (K8s namespace-per-workspace vs. a managed sandbox-compute vendor) — an infrastructure decision, not a UI gap.

**Tab order (decided, not arbitrary):** VDI first/default, then IDE, Notebook, Console, Playground. Reasoning: `docs/PRD.md`'s opening line frames the whole platform as "NayaOne-style VDI + regulator Observation Deck + bank open banking sandbox" — VDI (the full provisioned test environment) is the platform's primary sandbox metaphor, and the other four are more granular, task-specific modes alongside it, not replacements for it.

| Component | Job | Persona | What breaks if deleted |
|---|---|---|---|
| `WorkspaceShell` | Tab-switches between the five modes below inside one workspace; owns the persistent workspace-identity header (workspace id, status, expiry) | All workspace users | No consistent frame — each mode would reinvent its own header/chrome |
| `VdiSessionPane` (VDI mode, default tab) | Streamed remote-desktop view of the sandbox's provisioned test environment inside a bordered device frame (title bar: session name + connection-state indicator + disconnect/fullscreen/restart controls) | Anyone evaluating the platform's core "full test environment" pitch — the founding product metaphor, not an afterthought | The platform loses its primary sandbox metaphor — everything else becomes granular tooling with no "this is your environment" anchor. **Real as of migration 0074 — a live `<iframe>` to a genuine per-workspace Docker/code-server container** when provisioning succeeds; falls back to a disconnected placeholder on provisioning failure (`compute_error`). |
| `CodeEditorPane` (IDE mode) | File tree (left rail, illustrative static entries — `client.py`/`test_ais.py`/`README.md`, labeled as not backed by a real filesystem) + one open placeholder tab + tabbed code editor (center, hand-tokenized illustrative Python calling this platform's real `GET /accounts` AIS endpoint via `--workspace-syntax-*` tokens) + gutter with line numbers and one illustrative error marker + a disabled "Run (preview)" action feeding a bottom output pane labeled "Preview only — not executed." Layout (file-tree width, tab-strip-above-editor, bottom-docked output) follows the converging pattern across mainstream Python IDEs surveyed at https://www.netguru.com/blog/top-python-ides — full account in Section 1.7. | Fintech engineer integrating against reference APIs | No general-purpose code-editing mode — fintechs writing real integration code have nowhere to work |
| `NotebookCellList` (Notebook mode) | Vertical stack of interleaved markdown + code cells, each with its own run button and inline output directly beneath it (not a shared console) | Anyone following an AIS/ML/DLT sandbox walkthrough | No guided, narrative-style walkthrough mode — the AIS/ML/DLT onboarding path loses its explainable step-by-step format |
| `TerminalConsole` (Console mode) | Scoped REPL/terminal: single input line pinned to bottom, scrolling output history above, a visible connection/session-state indicator (this is a sandboxed backend session, not a local shell — that distinction must always be visible, never implied to be the user's own machine) | Engineers who want a raw scripted interaction | No lightweight scripted-interaction mode for users who don't want the full IDE |
| `ApiPlaygroundPanel` (Playground mode) | API request tester: request builder (method + URL + headers + body) on one side, response viewer (status, headers, body, timing) on the other — tests the platform's own AIS/PIS/CoF/CoP/NAMQR endpoints directly | Every persona evaluating the sandbox's actual APIs — the highest-value mode to actually wire live, since it needs no separate compute provisioning to be useful today | No fast way to test real sandbox endpoints without writing code first — this is most fintechs' actual first action, so losing it loses the fastest path to a first successful call |

**Status (updated 2026-09-16):** Playground and VDI are both real, live functionality today — Playground against already-shipped endpoints (AIS/PIS/CoF/CoP/NAMQR), VDI via the per-workspace Docker/code-server container described above. IDE and Console remain honest "not yet available" shell states (no editor/terminal library wired at all); Notebook is real but limited to one fixed pipeline, not arbitrary code.

### 2.3 Components still missing (build these)
| Component | Purpose | Blocks which goal |
|---|---|---|
| `ProgressionChart` | Points/XP over time (not just current value) | Blocked on backend aggregate endpoint — build UI shell now, wire later |
| ~~`CredentialsPanel`~~ **Built 2026-09-09** | API key generation and revocation (no rotate endpoint exists — presented honestly as revoke-then-create) — `/credentials` route, wired live to identity-service, linked from console nav | Console developer-experience gap — closed |
| `TokenReferencePage` | Live rendering of design tokens (colors, type scale, components) for internal engineering reference | Prevents hand-rolled styling drift |
| `IntegrationPicker` | Guided choice between direct API / hosted flow / SDK for an innovator's first integration | Console onboarding gap |
| `RolesGlossaryPanel` | Persistent PSU/ASPSP/AISP/PISP glossary in-console (not just marketing copy) | Console help/documentation gap |
| `PortfolioOverview` | Fleet-level view — active sandboxes, live evaluations, flagged/breached items across ALL applications. Needed by the Section 4.3 regulator journey (Stage 4, step 12's disagreement gap and the consolidated gap list) as the missing link between per-application Observation and org-wide Audit — no aggregate backend query exists yet, so this also needs a new endpoint, not just a UI. | Regulator oversight gap |
| `ComplianceControlsPanel` | Policy sign-off state, permission status, approval artifacts | Regulator oversight gap |
| ~~`Breadcrumb` (console)~~ **Built 2026-09-09** | Real `Operate / Lifecycle`-style trail — `AppShell.tsx`'s `<nav className="breadcrumb">`, live on every console route | Console IA completeness — closed |

**Built, pending live verification (2026-09-08):** the ten orphaned services below now have real console routes — `/risk`, `/dispute`, `/ledger`, `/policy`, `/atm`, `/infrastructure` (Rails & extensions), `/digital-id`, `/consents`, `/regulatory-status`, `/digital-trust` (Trust & identity, the new nav group; `/digital-trust` combines the three-service DigiNam PKI cluster in one tab-switched page since it's usually viewed as one logical flow — see Section 3.5). All ten call their real backend via the gateway's `UPSTREAM_*` proxy, same pattern as `/workspaces`' Playground; none render placeholder data. **Live-verified 2026-09-08** (dev server + real browser via claude-in-chrome + all backing services run locally against the real Postgres) — see Section 6's validation-run log for exactly what was exercised and what remains open. `/risk` and `/dispute` use the `ResourceCardGrid` fleet pattern (live, individually-actionable cases); `/ledger`, `/policy`, `/atm`, `/infrastructure`, `/digital-id`, `/consents`, `/regulatory-status`, `/digital-trust` use table+action per Section 5. `esignature-service` gained one new real endpoint (`GET /signatures`) since it had no list route to back an honest console table.

---

## 3. Navigation Architecture

### 3.1 Console sidebar (`AppShell.tsx`)
Grouped, not flat — grouping is machine-readable (`NAV_GROUPS`) and drives the section eyebrow automatically:

```
Operate            → Home, Apply, Lifecycle, TPP, Workspaces
Rails & extensions → NPS, NAMQR, DLT, ML, Tokenisation, Economics, NPS 2030,
                     Risk cases, Disputes, Product ledger, Policy as code,
                     ATM network, USF infrastructure
Trust & identity   → Digital ID, Consents, Regulatory status, Digital trust (PKI)
Data               → Synthetic data, Marketplace, Institutions
Supervise          → Observation, Audit, Notifications
```

**Verified against `apps/web/components/AppShell.tsx`'s actual `NAV_GROUPS` (re-read 2026-09-08):** the grouping above matches the shipped code exactly. **Verified against `docs/service-boundaries.md`'s ownership map:** no nav item, component spec, or journey in this document implies a console page reading another service's table directly — every cross-service data need in this system routes through the owning service's HTTP API (`UPSTREAM_*`), matching the standing unbundle rule. The ten-service route gap this ownership map originally surfaced (`ledger-service`, `risk-service`, `dispute-service`, `policy-service`, `digital-id-service`, `consent-service`, `regulatory-status-service`, the DigiNam PKI cluster, `atm-service`, `infrastructure-service`) is now closed — real routes and nav entries exist for all ten (Section 3.5 has the full route-to-schema map).

**Closed 2026-09-09:** real breadcrumb layer under the section eyebrow (`Home / <current page>`, derived from the same `NAV_GROUPS` config as the sidebar so it can never drift out of sync — Section 3.4 IA rule 4). Live-verified in a real browser across multiple pages; typecheck/build/`guard:naming`/`guard:copy` all clean. Session-state banner (401/expired) was checked and found **already shipped** (`AppShell.tsx`'s `sessionExpired` block) — this target addition was stale, not actually outstanding.

**Remaining target addition:**
- Consider icon-rail shell (cloud-console pattern) as a future denser alternative — flagged, not committed, needs a full IA rebuild decision

### 3.2 Marketing nav
```
How it works | The Sandbox | Audiences (Banks/Innovators/Regulators/Vendors) | Resources (Docs/Open banking/News/Success) | RegLens | Apply (CTA)
```

### 3.4 IA rules (locked)
2. `/partners` = short logos/roles; `/for/*` = full narratives — don't collapse these
3. Only root/home pages own links to top-level siblings; child pages link back to home only
4. Regrouping the console sidebar updates one config (`NAV_GROUPS`), never hand-edited per page

### 3.5 Full site route map (absorbed from `docs/sitemap.md`, now retired — this is the sole route-of-record)

**Marketing (`apps/marketing`, local `:3101`)** — no schema backing (static/content pages; where a page surfaces live data it reads via the gateway, not a direct schema):
```text
/                      Home — brand-first hero + below-fold thesis
/how-it-works          Journey (nav parent) → Eligibility under menu
/eligibility           Tracks + BoN / NAMFISA / CRAN process pointers
/success-stories       Empty until regulator-cleared (under Resources menu)
/apply                 Bridge to app apply
/sandbox               Hub — long-scroll sections + deep links
/sandbox/digital
/sandbox/data
/sandbox/marketplace
/sandbox/observation   Deck + Buffr RegLens
/open-banking          Roles (AIS / PISP / CoF) + consent + MoU note (Resources menu)
/for/banks             Audiences menu
/for/innovators
/for/regulators
/for/vendors
/partners              Audiences menu (summary)
/resources             Docs + supervisor links (nav parent)
/news                  Under Resources menu
/reglens               Standalone nav entry (RegLens marketing page)
/privacy, /terms       Legal pages
```
Primary marketing nav: How it works · The Sandbox · Audiences · Resources · RegLens · Apply.

**Product app (`apps/web`, local `:3100`)** — every route annotated with the schema/table(s) it reads or writes and the owning service, per `docs/schema.md`'s entity map and `docs/schema-port-map.md`:

| Route | Job | Schema / owning service |
|---|---|---|
| `/` | Persona home + gateway health | No dedicated schema — aggregates service health only |
| `/apply` | Create sandbox application | `sandbox_applications` (`sandbox-lifecycle-service`) |
| `/lifecycle` | List / transition / regulators / rails / eligibility / agreement / activity / exit | `sandbox_applications`, `application_regulators`, `application_rail_products`, `testing_agreements`, `sandbox_activity_logs`, `exit_pack_artifacts`, `sandbox_exit_certificates`, `eligibility_rubric_configs`, `evidence_*` (`sandbox-lifecycle-service`) |
| `/tpp` | OB consent → AIS / CoF / CoP / PISP | `oauth_clients`, `open_banking_consents`, `oauth_authorization_codes`/`tokens` (`oidc-service`); no owned tables, HTTP-only (`ais-service`); `payment_orders`, `payment_quotes` (`pis-service`); `cof_audit_logs` (`cof-service`); `cop_audit_logs` (`cop-service`) |
| `/nps` | NPS FMI console (ACH / instant / RTGS / cycle clock / settlement balances + card/emoney/channel) | `namclear_*` (`namclear-service`), `niss_*` (`niss-service`), `ips_*` (`ips-service`), `sadc_rtgs_*` (`sadc-rtgs-service`), `card_authorizations` (`card-service`), `emoney_*` (`emoney-service`), `channel_sessions`/`channel_session_steps` (`channel-service`) |
| `/namqr` | NAMQR: payload → trust-check → orchestrate | `namqr_trust_checks`, `namqr_payloads`, `namqr_transactions` (`qr-service`) |
| `/dlt` | Besu-stand-in chain: session → append block → inspect | `dlt_sandbox_sessions`, `dlt_blocks` (`distributed-ledger-sandbox-service`) |
| `/ml` | AI/ML notebook stand-in: session → run → history | `ml_sandbox_sessions`, `ml_notebook_runs` (`ml-sandbox-service`); `ml_sandbox_scorecards` (reviewer scores, same service, `0020`) |
| `/tokenisation` | Asset → activate → mint | `tokenisation_assets`, `tokenisation_mint_requests` (`tokenisation-sandbox-service`) |
| `/economics` | PSD-10 fee-cap monitor | `economics_*` (`economics-service`) |
| `/nps-roadmap` | NPS 2030 quarterly ritual reviews | `nps_roadmap_reviews`, `nps_roadmap_commitments` (`nps-roadmap-service`) |
| `/data` | Synthetic catalog + bank sample transactions | `synthetic_customers`, `merchants` (`synthetic-data-service`); `bank_accounts`, `transactions` via HTTP only, never direct read (`bank-simulator-service`, sole writer) |
| `/marketplace` | Listings + scorecards + challenges + Test in Sandbox | `marketplace_listings`, `vendor_scorecards`, `corporate_challenges` (`marketplace-service`); `workspaces` via HTTP (`workspace-service`) |
| `/workspaces` | List / provision / READY / SUSPEND / DESTROY | `workspaces` (`workspace-service`) |
| `/observation` | Deck + Buffr RegLens HITL + directives/meetings + deck/nps fan-out | No owned tables — pure HTTP aggregator (`observation-deck-service`) fanning out to `sandbox-lifecycle-service`, `regulator-workflow-service`, and NPS FMI health endpoints; `buffr_reglens_runs`/`buffr_reglens_findings` (`reglens-service`) for the RegLens tab |
| `/institutions` | Host institution packs + rails (BIAN landscapes) | `institutions`, `rail_products` (`institution-service`) |
| `/audit` | `audit_events` list | `audit_events` (`audit-service`, FORCE RLS) |
| `/notifications` | Queue + send demo | `notifications` (`notification-service`) |
| `/risk` | Fraud/AML case queue (`ResourceCardGrid`, transitions) | `risk_alerts`, `risk_cases` (`risk-service`) |
| `/dispute` | Refund/chargeback/service-issue case queue (`ResourceCardGrid`, transitions) | `dispute_*` (`dispute-service`) |
| `/ledger` | Product double-entry ledger accounts (table+action) | `ledger_*`, `reconciliation_*` (`ledger-service`) |
| `/policy` | Policy-as-code definitions + test evaluation | `policy_definitions`, `policy_evaluations` (`policy-service`) |
| `/atm` | Simulated ATM/VTM/blockchain-ATM network | `atm_terminals`, `atm_transactions` (`atm-service`) |
| `/infrastructure` | CRAN USF tower/subsidy/coverage-gap reference data | `usf_towers`, `usf_subsidy_disbursements`, `usf_coverage_gaps` (`infrastructure-service`) |
| `/digital-id` | Synthetic e-KYC verification requests | `id_verification_requests`, `id_verification_status_log`, `id_verification_checks` (`digital-id-service`) |
| `/consents` | General-purpose credential-sharing consent | `consent_requests`, `consent_status_log`, `consent_data_shares` (`consent-service`) |
| `/regulatory-status` | Simulated TPP regulatory-status checks | `regulatory_status_fixtures`, `regulatory_status_checks` (`regulatory-status-service`) |
| `/digital-trust` | DigiNam PKI cluster — accreditations / certificates / signatures (tab-switched, one page over three services) | `csp_accreditations` (`pki-service`); `digital_certificates`, `certificate_status_checks` (`certificate-service`); `electronic_signatures`, `electronic_signature_verifications` (`esignature-service`) |
| `/dpi-journey` | Stitched DPI demo: identity → consent share → DigiNam ADVANCED signature | same services via gateway `UPSTREAM_*` |

**Built, pending live verification (2026-09-08):** the ten services above (`ledger-service`, `risk-service`, `dispute-service`, `policy-service`, `digital-id-service`, `consent-service`, `regulatory-status-service`, the DigiNam PKI cluster, `atm-service`, `infrastructure-service`) previously had schema and a running backend with no console route at all — real, wired pages now exist (Section 2.3 formerly tracked this as a component gap; that tracking is now historical, kept below for traceability). **Live-verified 2026-09-08**, not just typecheck/build clean — see Section 6's validation-run log for the exact scope of what was exercised. `esignature-service` gained one new endpoint, `GET /signatures`, to back its tab honestly (it had create/get/verify but no list route before this pass).

```text
```

**Production hosts:**
```text
sandbox.buffr.ai              Marketing
app.sandbox.buffr.ai          Product UI
api.sandbox.buffr.ai          Gateway
ais.sandbox.buffr.ai          Open banking
data.sandbox.buffr.ai         Synthetic data API
docs.sandbox.buffr.ai         Docs
assets.sandbox.buffr.ai       Static/CDN assets (brand and documentation images)
<institution>.sandbox.buffr.ai  One host per simulated institution, served by the gateway (no `sim` label)
```
`buffrsandbox/CLAUDE.md` "Domain hosts" lists the same hosts (updated 2026-10-14).

---

## 4. User Journeys (replaced in full 2026-09-09 — see note below)


**Design-relevant product-truth constraints (do not violate visually) — carried forward unchanged:**
- Track assignment (Notification vs. Full Sandbox) is a regulator decision, never a platform-computed score — no console UI may present a "recommended track" or auto-classification as if the platform has that authority. `eligibility_snapshot` is advisory input only; render it labeled as such (e.g. "Eligibility snapshot (advisory)"), never as a verdict.
- `workspace-service`'s `endpoint_url` is real (a live Docker/code-server container URL) when compute provisioning succeeds — VDI's console tab embeds it live (updated 2026-09-16). IDE and Console still have no real backend; the Workspaces UI must keep showing those two honestly (a real "not yet available" state), never fake embedded chrome implying a working environment exists there.
- Exit certificates never imply a licence. Exit-pack UI must visually distinguish "sandbox exit" from any licensing-adjacent claim (no badge/seal styling that could be mistaken for regulatory approval).
- `/institutions` must render each BIAN service domain with an explicit fidelity indicator (Live API / Seeded data / Documented-gap — from `docs/institutions/`), never presenting a documented-only capability with the same visual weight as a live one. A three-state `StatusBadge` variant (not a binary "available/unavailable") is the correct primitive here.
- `/ml` has two same-shaped-but-different-source scorecards (`ml_sandbox_scorecards`, human-reviewer-entered) and an auto-computed evaluation object (confusion matrix/accuracy/AUC) that share field names (`explainability`/`robustness`/`privacy`/`fairness`) at the data layer. These must render as two visually distinct panels, never merged into one card — closed 2026-09-08, see Section 4c.

### 4.0 Personas — full profile, not just a label

| Persona | Who they are | Primary goal | Enters via | Exits via |
|---|---|---|---|---|
| **Innovator (fintech or TPP)** | Product/eng lead at an innovator or TPP wanting to prove technical behavior under supervision | Get from idea → tested integration → regulator-recognized exit evidence | Marketing `/for/innovators` → `/apply`, or directly if invited by a host | Exit certificate issued, or withdrawal |
| **Host (innovation/procurement)** | Innovation team member evaluating vendors for a real pilot | Find and de-risk a vendor before committing budget | Marketing `/for/banks` → console, or a vendor-initiated invite | Vendor selected for real pilot, or evaluation declined |
| **Regulator (BoN/NAMFISA/CRAN)** | Case officer or supervisor-org admin | Review applications, supervise live tests, issue exit decisions | Direct console login (`REGULATOR` org type) | Application decision recorded, ongoing supervision |
| **Vendor (marketplace)** | Sales/product person at a company listing on the marketplace | Get discovered, get evaluated, close deals | Marketing `/for/vendors` → console `/marketplace` | Listing published, evaluation won/lost |
| **Platform operator (Buffr)** | Internal ops/admin | Keep the platform running, resolve escalations, onboard new regulators/orgs | Direct console access, higher privilege | N/A — ongoing role |

Every journey below is checked against Appendix A0 (Section 9): name every persona in the flow, trace the *one* path each takes (not the union of all possible routes), check every screen-to-screen handoff, compare structurally-identical sibling routes for consistent protection.

### 4.1 Innovator — full journey (Discovery → Exit)

**Stage 1: Discovery (before any account exists)**
1. Lands on marketing `/` or `/for/innovators` — sees value prop, no login required
2. Reads `/eligibility` — sees track definitions (Notification vs. Full Sandbox), sees the advisory-only disclaimer language they'll see again later
3. Reads `/open-banking` glossary if unfamiliar with AIS/PISP/CoF terms
4. Clicks Apply → marketing's `/apply` bridge page (explains what happens next) → deep-links into `app.sandbox.buffr.ai/apply`

**What must be true here:** the marketing→console handoff must not require re-reading anything already explained; `/apply`'s bridge page must set expectations honestly (a real timeline, not "instant approval").

**Stage 2: Application (`/apply`)**
5. Fills out application form — org details, product description, requested track
6. Submits — system runs `eligibility_snapshot` (advisory only) and displays it back **labeled explicitly as advisory** ("Eligibility snapshot (advisory) — this is not a decision")
7. Sees a success panel

**Closed 2026-09-09 (was flagged as a gap here):** the success panel links directly into `/lifecycle` via a real button (`router.push`) — verified present in `apps/web/app/(console)/apply/page.tsx`.

**Stage 3: Waiting for regulator review (`/lifecycle`)**
8. Returns to `/lifecycle`, finds their application by ID (master-detail list — their own row)
9. Sees application status: `SUBMITTED` → sees which regulator(s) are assigned (BoN/NAMFISA by default; +CRAN if rail-triggered) and, per Section 4a's UI implication, **why** if multiple regulators are shown (the MoU that justified the pairing)
10. **Wait state — no visible action available.** Real, open gap: does the innovator see a queue position, an estimate, or nothing? Currently: nothing. The honest current state must be shown explicitly, not implied: "Awaiting regulator review — no estimated timeline available."
11. If a regulator requests more info, the innovator should see a specific, actionable prompt, not a generic "pending" state — this must exist as its own distinct screen state
12. Track gets assigned by the regulator (never platform-computed) — innovator sees the assigned track; if it differs from their expectation, no explanation UI exists yet beyond the regulator's own notes (real gap, not closed)

**Stage 4: Workspace provisioning (`/workspaces`)**
13. Once approved, innovator provisions a workspace from `/lifecycle`'s detail pane or `/workspaces` directly — must be clear whether these are linked or independent (still an open documentation/schema question, Section 4.1's original flagged handoff requirement)
14. Workspace shows `PROVISIONING` → `READY` (this is a synchronous seed-based provision today, so it should be fast, not a long poll)
15. Opens the workspace — `WorkspaceShell` renders, VDI tab default; live `<iframe>` into a real per-workspace Docker/code-server session when provisioning succeeded (since 2026-09-16), a disconnected placeholder if compute provisioning failed
16. Switches to Playground tab (also real/functional) — tests AIS/PIS/CoF/CoP/NAMQR endpoints directly against sandboxed data

**Real gap:** no guided first-run exists — an innovator gets a bare workspace with no walkthrough. This should be a real onboarding checklist or guided-tour component, not assumed to be self-evident.

**Stage 5: Testing (`/tpp`, `/dlt`, `/ml`, `/tokenisation`, `/namqr` as relevant)**
17. Works through OAuth/PKCE consent flow on `/tpp`
18. Makes real AIS/PIS/CoF/CoP calls against synthetic bank data
19. Hits fault-injection scenarios (e.g. `consent_expired`) — must see an in-product signal this was intentional test data, not silently wonder if it's a bug (currently only inferable from `error_behavior` metadata in the raw response — needs a friendlier hint)
20. Can pause and resume — must not silently hit the workspace idle-timeout and lose progress without warning (the idle-warning notification must actually reach the innovator, not just log server-side)

**Stage 6: Supervision (visible to fintech, driven by regulator)**
21. Regulator/case officer observes via Observation Deck — innovator does NOT see the Deck, but should see **their own supervised status** somewhere (a simplified "you are being observed, here's what's visible to your regulator" panel). This transparency-to-the-fintech surface doesn't exist as a dedicated screen today.

**Stage 7: Exit**
22. Regulator issues exit certificate — innovator sees this as a dashboard event; confirm this is dashboard-only today and that it's sufficient (no email/notification-service integration confirmed yet)
23. Sees `exit_onward_path` — regulator-assigned, not self-service; fintech's screen should show this as read-only, clearly attributed to the regulator's decision
24. Exit certificate is visually distinct from any licensing claim (Standing Rule 8) — must render as evidence, never a seal/badge implying regulatory approval
25. If rejected: sees a reason code (needs a real taxonomy, not free-text) and a clear "can I re-apply" path (currently unclear whether a new application sees prior history)

**Innovator journey — consolidated gap list**
- [ ] Queue-position/estimate messaging during wait state (Stage 3, step 10)
- [ ] Guided first-run walkthrough on workspace provision (Stage 4, step 16)
- [ ] Friendlier in-product fault-injection hint (Stage 5, step 19)
- [ ] Idle-timeout warning actually reaching the innovator, not just server-logged (Stage 5, step 20)
- [ ] "You are being observed" transparency panel (Stage 6, step 21)
- [ ] Structured rejection-reason taxonomy + re-apply path clarity (Stage 7, step 25)

### 4.2 Host — full journey (Procurement flow)

**Stage 1: Discovery**
1. Lands on `/for/banks` — sees institution-specific framing (procurement, not engineering, is the actual problem). Renamed from `HOST_BANK` to `HOST` (2026-09-16, `0076_host_institution_type.sql`) — Buffr Sandbox can host non-bank institutions (MNOs, PSPs, MFIs, e-money issuers) offering overlapping services, tracked via the new `institution_type` domain rather than assuming every host is a bank.
2. Logs into console as `HOST_OPS` role

**Stage 2: Vendor discovery (`/marketplace`)**
3. Browses listings — master-detail split, list left, vendor detail right
4. **Open question, no UI exists yet:** is there an internal approval/budget-sign-off step before starting an evaluation? If not decided, the console should not silently assume single-click evaluation is fine for every bank's procurement process — this needs a product decision, then a UI gate if the answer is yes.

**Stage 3: Evaluation setup**
5. Clicks "Test in Sandbox" on a shortlisted vendor's listing
6. **Gap:** if evaluating 3 vendors for the same use case, can the bank configure identical test scenarios across all 3 for a fair comparison? Currently each evaluation is configured independently — no "clone this test config" affordance exists.
7. Workspace provisions with real Docker/code-server compute (B12 shipped 2026-09-16) — pre-loading it with vendor context specifically (E39) is still open, tracked separately in Group 5

**Closed 2026-09-09 (was a dead end here):** clicking "Test in Sandbox" now captures the real provisioned workspace's id from the response and shows a real "Open in Workspaces →" link — previously the UI only showed a text note with no way to reach the workspace it had just created. See `apps/web/app/(console)/marketplace/page.tsx`.

**Stage 4: Running the evaluation**
8. Bank's team runs scenarios against the vendor's reference integration
9. Sees results accumulate in a scorecard — private per evaluating bank; the UI should still make this privacy scope visible to the evaluator ("this scorecard is visible only to your organization")

**Fixed 2026-09-09 (was a real tenancy defect, not just a missing feature):** `GET /scorecards` (`apps/marketplace-service/src/main.ts`) had **no `org_id` filter at all** — any org could read every other org's evaluation scores for a listing, unlike the sibling `GET /listings`/`GET /challenges` endpoints, which do filter by org. Now scoped to the requesting org on both query branches; verified live (two different `x-org-id` values against the same listing each see only their own scorecard).

**Stage 5: Decision**
10. Submits/finalizes the vendor scorecard
11. **Gap:** what's the actual handoff artifact when moving from sandbox to a real pilot? Today: nothing — this happens entirely outside the platform. This is either a deliberate scope boundary (state it explicitly in the UI: "Buffr Sandbox evaluation ends here — pilot handoff is between you and the vendor directly") or a real product gap to close.
12. If declining a vendor mid-evaluation: needs an accept/decline/cancel gate that doesn't exist yet.

**Host journey — consolidated gap list**
- [ ] Decide + build (or explicitly rule out) an internal approval gate before evaluation start
- [ ] "Clone test config across shortlisted vendors" affordance
- [ ] Explicit privacy-scope statement on scorecards
- [ ] Explicit statement of where the platform's responsibility ends (sandbox exit → real pilot handoff)
- [ ] Evaluation accept/decline/cancel gate

### 4.3 Regulator (case officer) — full journey

**Stage 1: Entry**
1. Logs into console as `REGULATOR` org (BoN/NAMFISA/CRAN)
2. Lands on console home — sees persona-scoped tiles

**Stage 2: Application review queue**
3. Goes to `/lifecycle` — sees applications assigned to their org (via `application_regulators`)
4. **Gap:** is case-officer assignment automatic (round-robin) or manual? Confirm the UI actually surfaces whichever answer is true, not just that an API exists for it.
5. Opens an application detail (master-detail right pane) — sees eligibility snapshot (advisory-labeled), MoU justification if multi-regulator, testing agreement terms

**Stage 3: Review actions**
6. Can request more info (pausing review) — must render as a distinct actionable state on the innovator's side too (cross-reference Section 4.1 Stage 3, step 11)
7. Assigns track (Notification/Full Sandbox) — this is the one moment the regulator, not the platform, makes this call; UI must never suggest a "recommended" track
8. Approves → application moves to active supervision

**Stage 4: Live supervision (`/observation`)**
9. Sees the innovator's live workspace activity — Deck view, fanned out from `sandbox-lifecycle-service`
10. Sees breach alerts (from `risk-service`'s cases OR `observation-deck-service`'s breach-status — must be visually distinct per Standing Rule 8's CC8 row, these are two different things)
11. Reviews Buffr RegLens findings (HITL) — must render with lower visual certainty than confirmed breach alerts (Section 4a's UI implication) since RegLens findings are pre-official
12. If multi-supervisor (BoN+NAMFISA, or +CRAN): **real gap, never exercised** — what does disagreement look like on screen? Today: no UI represents a disagreement state at all — this needs to exist before it's needed in a real case.

**Stage 5: Exit decision**
13. Reviews exit-pack evidence (attributed per-service, per Standing Rule 8's evidence-attribution rule — AIS evidence from `ais-service`, PIS from `pis-service`, etc., never blended into "the platform")
14. Issues exit certificate with `exit_onward_path`
15. Or rejects with a structured reason code (taxonomy still needs to be built)

**Regulator journey — consolidated gap list**
- [ ] Confirm case-officer assignment is visible in UI, not just API-level
- [ ] Multi-supervisor disagreement — build an actual screen state (currently doesn't exist even as a stub)
- [ ] Structured rejection-reason taxonomy (shared gap with innovator journey)
- [ ] `PortfolioOverview` (fleet-level, across all applications — Section 2.3's flagged component gap)

### 4.4 Vendor — full journey

**Stage 1: Listing**
1. Logs in as vendor org, goes to `/marketplace`
2. Creates a listing — status starts `DRAFT` (de facto moderation queue)
3. **Gap:** no explicit "under review" vs "published" visual distinction beyond the status badge — confirm `StatusBadge` alone is sufficient signal, or whether a vendor needs more context on what happens during `DRAFT`.

**Stage 2: Getting evaluated**
4. Gets invited to an evaluation by a host (or can decline — not yet built, flagged in the host journey too)
5. Sees evaluation status but not the bank's internal scorecard (private per evaluator — see the 2026-09-09 tenancy fix noted in Section 4.2)
6. Can see their own scorecard results across evaluations (already true — `GET /scorecards?listing_id=`)

**Stage 3: Ongoing**
7. Sees marketplace analytics? **Gap:** currently no aggregate view (listing views, evaluations completed) exists — only per-evaluation feedback.

**Vendor journey — consolidated gap list**
- [ ] Accept/decline evaluation invite (shared with host journey — same missing endpoint)
- [ ] Aggregate vendor-facing analytics (views, evaluations count)

### 4.5 Platform operator (Buffr) — full journey

This persona has **no dedicated console surface today** — this itself is the gap.

1. Needs to onboard a new regulator org (a partial runbook exists for CRAN specifically, no general onboarding flow)
2. Needs to pause/terminate a workspace outside regulator controls (`emergency-stop` exists, but **no `PLATFORM_ADMIN`-only access gate** — currently reachable by anyone who can reach the service)
3. Needs to reassign a case officer's caseload
4. Needs to export an org's data on offboarding — **re-corrected 2026-09-09: `GET /orgs/:id/export` (T138) does exist**, in `apps/identity-service/src/main.ts` (org record, members, API-key metadata — never key secrets — plus the org's own status log). The prior note in this section claiming the endpoint did not exist anywhere in the backend was itself wrong (a doc/code drift from concurrent edits, not a re-verified fact) and is now retracted. The real, still-open gap is narrower than "unbuilt": the endpoint has **no `PLATFORM_ADMIN`-only access gate** — it is reachable by anyone who can reach `identity-service`, same as `emergency-stop` in item 2. Formal org closure (SUSPENDED/CLOSED transition) is a separate step handled via the existing status log, not part of export itself.
5. Needs visibility across the entire platform — which itself needs its own access control and audit trail, since it's the single highest-privilege account

**Platform operator journey — consolidated gap list (the least-built journey of all five)**
- [ ] `PLATFORM_ADMIN` role-gate middleware for all operator-scoped actions (highest-priority security gap)
- [ ] A real operator console surface — today these actions exist as bare API endpoints with no dedicated UI at all
- [ ] Regulator-onboarding runbook generalized beyond the CRAN-specific partial answer

### 4.7 Marketing: Conversion journey
```
Home → /for/[audience] → Apply (deep-link into console)
```
Simple, already correct — the standard to hold every future marketing page to.

### 4.8 Cross-journey consistency checks (run these, not just each journey alone)

Per Appendix A0 rule 4 (compare sibling routes, don't fix once and assume it generalizes):
- [ ] Every "wait for someone else to act" state (innovator waiting on regulator, vendor waiting on bank, host waiting on a regulator decision) should use the **same visual pattern** for "no estimate available" — audit all three for consistency, don't let each be invented separately
- [ ] Every "you were declined/rejected" state (application rejection, evaluation decline, evaluation not advanced) should use the same reason-code + next-step pattern

---

## 4a. Regulator & Tenancy Model (absorbed from `docs/regulator-model.md` and `docs/cran-service-map.md`, both retired)

Org type `REGULATOR` gets Observation Deck access. Three Namibian supervisors share the platform: **BoN** and **NAMFISA** are seeded as the *default* dual `application_regulators` pair on a typical application; **CRAN** is a first-class `regulators` row (seed `0021`) assigned to a given application only when postal/USSD/ICT/channel rails or an MoU-sludge case applies (`default_dual: false` for CRAN in the Namibia pack) — never hardcoded onto every payments-only application. None of the three runs live digital sandbox infrastructure themselves; each owns a regulatory *process* (BoN FinTech Innovations/PSDs, NAMFISA seven-stage NBFI guidance note, CRAN's planned ICT sandbox policy under ISBP 2026-2030). Exit certificates never imply a licence grant, regardless of which regulator(s) are assigned.

**Sludge MoUs are data, not prose:** `regulator_mou` (`0048`, owned by `regulator-workflow-service`, `GET /mous`/`GET /mous/:id`) — BoN↔CRAN (6 Dec 2024: mobile money, USSD, SIM, cybersecurity, ETA 2019, open banking/finance) and NAMFISA↔CRAN (27 Nov 2023: digital fintech, SIM, cyber, ETA). `application_regulators.mou_id` records which MoU justified a multi-regulator row. **UI implication:** any application-detail view showing multiple assigned regulators (`/lifecycle`) should be able to surface *why* a given regulator pairing exists (the MoU), not just list regulator names side by side with no stated relationship — this is what makes "shared infrastructure" a legible product idea rather than an arbitrary multi-select.

**CGAP's five sandbox design elements, mapped onto the schema this platform already has** (informs what `/lifecycle` and `/apply` must expose, not new tables): eligibility → `sandbox_track` + `eligibility_rubric_configs`; governance → `regulator-workflow-service` + multi-supervisor review; timing → `sandbox_application_status` progression; test restrictions → `testing_agreements` caps; exit options → `sandbox_exit_certificates` (Buffr Sandbox only ever produces a no-objection-equivalent evidence pack, never a licence or legislative change).

**Cross-border / GFIN:** `gfin_share_records` (`partner_regulator_code`, `mou_reference`) via `regulator-workflow-service` `/regulators/gfin/shares`. Framed around a specific corridor and rail (e.g. NAD/ZAR remittance), never an undifferentiated "international" track — any GFIN-share UI must name the corridor, not just "cross-border." Synthetic-only data applies to the GFIN track exactly as it does domestically.

**Observation Deck dual-mode** (both share the same `REGULATOR` tenant and Deck shell — `/observation`): sandbox observation (case officers on assigned applications: caps, breaches, exit packs, API traces — operational/audit evidence bar) vs. Buffr RegLens (policy/MoU coordination: horizontal sludge, pre-rulemaking checks, MoU-topic reports — HITL-before-anything-is-official evidence bar). **UI implication:** `/observation` must visually distinguish which mode a given panel/tab belongs to — a RegLens finding is not yet official and must never render with the same visual weight/certainty as a confirmed breach alert from sandbox observation.

**CRAN as Root CA (ETA 2019 Ch.5, DigiNam PKI simulation):** covered by the `/digital-trust` page (Section 3.5) — `pki-service` accredits, `certificate-service` issues, `esignature-service` signs. Sandbox-only simulation; not integrated with the real CA trust chain. **Corrected 2026-09-16:** "no real CA trust chain" describes this simulation's own choice, not the state of the real world — CRAN's actual National Root CA is live (Root CA & Trust Infrastructure and Go Live both marked COMPLETED in CRAN's 14 Sep 2026 presentation), 4-tier (Root CA → Accredited CSPs/Issuing CAs → Subscribers → Relying Parties), HSM FIPS 140-2/140-3 Level 3. First accredited CSP: MHAISS. The Electronic Signature and Accreditation Regulations commenced 15 June 2026 (12-month regularisation window; ~90-business-day accreditation decision target).

### CRAN sitemap-to-capability mapping (from `docs/cran-service-map.md`)
Documentation only — there is no `cran-integration-service` and nothing here fetches, scrapes, or syncs data from cran.na live. Each row maps a publicly-documented CRAN function to a sandbox-only simulation already covered elsewhere in this document:

| CRAN sitemap section | Buffr Sandbox capability | Where |
|---|---|---|
| Licensing & enforcement | Sandbox application/testing-agreement lifecycle (never auto-licence) | `sandbox-lifecycle-service`, `/apply` + `/lifecycle` |
| Digital trust / PKI (DigiNam, ETA 2019 Ch.5) | Root CA / CSP accreditation, digital certificates, e-signatures | `/digital-trust` (Section 3.5) |
| Universal Service Fund | Tower rollout, subsidy disbursement, coverage-gap tracking (sandbox reference data) | `/infrastructure` (Section 3.5) |
| Consumer protection / SIM registration | Rail-triggered `application_regulators` assignment via `regulator_mou` | `regulator-workflow-service`, `/lifecycle` |
| ICT regulatory sandbox (policy, ISBP 2026-2030) | Buffr Sandbox itself — the shared digital layer CRAN can use as a `REGULATOR` tenant now | platform-wide |
| Technical standards | Referenced as test criteria in eligibility rubrics; not separately modeled | `sandbox-lifecycle-service` |
| Postal services (Communications Act Ch. VII) | NamPost institution pack; postal-financial product testing | `/institutions` |

### CRAN process: what exists, what the sandbox models, what it could add
**Public record (modelled as configuration, domains `cran_accreditation_*`, migrations 0128 and 0129).** Accreditation of certification service providers under the Electronic Transactions Act 4 of 2019 and the Accreditation Regulations (GN 953/2025, GG 8808; in force 15 June 2026 by GN 182/2026, GG 8949): classify, apply (Form 1, fee, certification practice statement, audit undertaking), evaluate, decide, accredited. Regulation figures: decision within 90 days of receipt, extendable by up to 60 (reg 5(2)); certificate valid four years (reg 6); renewal applied for 90 days before expiry and considered within 60 (reg 8); an unused certificate lapses after six months (reg 10(6)); fine up to N$500,000 for breaching conditions (reg 6). The CRAN briefing of 14 September 2026 states a 90 business day target and a N$50,000 fine for unaccredited services; both are kept as separate rows beside the regulation figures, and `GET /accreditations/:id` returns both dates. `pki-service` serves the process (`GET /accreditation-process`, `POST /accreditation-process/classify`) and the public register (`GET /accreditations`, ETA s.43(2)). Communications Act licensing (public notice, 14-day comments, s.39 criteria) and the BoN-CRAN MoU of December 2024 (joint committee on mobile money, USSD, open banking and open finance) are the other documented CRAN processes.

**Sandbox framework (configuration only, status `BUFFR_SANDBOX_FRAMEWORK`).** CRAN has announced an ICT sandbox but published no framework, criteria, legal basis or dates. This platform therefore designs its own, from CRAN's June 2026 outline and international regulatory sandbox practice, and labels it as ours: two models (`EXEMPTION`, `SUPERVISED`), three evaluations (`INITIAL`, `MID_TERM`, `FINAL`) and seven safeguards as `cran_sandbox_*` rows, following the same pattern as the NAMFISA process: time-boxed, instrument-cited, MFA-gated decisions, never an automatic licence. These rows are the sandbox's framework, not CRAN policy, and are replaced by CRAN's when it publishes.

**Could add once CRAN asks:** a trust-services cohort that rehearses accreditation, USSD fault scenarios, and recognised-signature interoperability tests against DigiNam. Joint BoN and CRAN assessment applies to USSD and mobile money.

**Framework:** these rows are Buffr Sandbox's own framework and are canonical here (owner decision, G-036). A regulator framework published later is added as a separate programme row, not a replacement.

## 4b. NPS FMI Rail Representation Rules (absorbed from `docs/nps-fmi.md` and `docs/regulatory-nps.md`, both retired)

Sandbox financial-market infrastructure for Namibia's domestic and regional payment rails. **Not** live BoN, Namclear, IPS operator, NAMSWITCH, or CRISPIM — every rail-state display in the console must read as sandbox evidence, never as a claim of live national infrastructure. Exit/authorisation artefacts never auto-licence a PSO or PSP.

**Rail services and their console surface** (all live-wired per Section 3.5): `namclear-service` (ACH, EnDo/EnCr only — not INSTANT), `niss-service` (RTGS final settlement), `ips-service` (24/7 instant push), `sadc-rtgs-service` (regional RTGS + TCIB roadmap), `card-service` (PSD-4 conduct), `emoney-service` (PSD-3 trust float), `channel-service` (USSD/agent/mobile/web playbooks), `nps-roadmap-service` (NPS 2030 ritual), `economics-service` (PSD-10 fee/capital monitor) — all surfaced on `/nps`; `ledger-service` (product double-entry ledger, **distinct from `niss_*` settlement**), `risk-service`, `dispute-service`, `policy-service` — now each with their own route (`/ledger`, `/risk`, `/dispute`, `/policy`, Section 3.5).

**Rail-aware payment paths** (must route by transaction type, never a single undifferentiated "payments" blob): `ON_US` (bank-simulator only), `EnCR`/`EnDo` (PIS → bank accept → Namclear batch/net → NISS, PSD-9), `INSTANT`/NRTC (PIS → bank accept → IPS → NISS T+0, PSD-11 interchange), RTGS high-value (`POST /niss/settlements/rtgs`, gross, no ACH batch), cross-border CMA LV (`/sadc-rtgs`, PSDIR-10 TCIB from 2027-04-01), Card CP/CNP (`card-service`, never Namclear/IPS), E-money (`emoney-service`, trust float recon).

**Display rules, each tied to the specific route(s) that must honor them:**
- **Authorization/acceptance on the bank ledger is not settlement finality on NISS** — customer- and case-officer-facing copy on `/nps` and `/tpp` (PIS-backed views) must never claim "settled" when a payment is only bank-accepted. This is the single most important rail-state distinction in the whole NPS surface; conflating the two is a factual misstatement, not a cosmetic one.
- **IPS is irrevocable push in sandbox** — reversal is a *new* instruction, never an in-place unwind. `/nps`'s instant tab must never offer an "undo" or "reverse" control that implies mutating the original instruction; a reversal must render as its own new row.
- **RTGS settled rows are immutable** (`SETTLED` never `UPDATE`d; corrections are reverse settlements) — `/nps`'s RTGS view follows the same no-edit-affordance rule as `/audit` (Standing Rule 8's audit-immutability row).
- **ACH cut-offs are real, fixed times** (weekday 12h00 + 16h40, Saturday 13h00, `Africa/Windhoek`) — `/nps`'s cycle clock must display the actual next-cutoff countdown, not a decorative clock icon; IPS does not wait on these cycles and must visually read as always-on by contrast.
- **PSD-8 is administrative penalties, not STP** — `/observation`'s Directives/FMI tab must label `fmi_penalty_notices` and `fmi_stp_attestations` as visually and terminologically distinct artefact types; the naming-conventions guard already enforces this at the code level (Section 7's naming-conventions cross-reference), the UI must not blur it back together.
- **Never claim live PSD-12 certification from Deck health checks alone** — any health/status badge on `/observation` or `/nps` sourced from automated checks must read as "operational metadata," never as a certification claim.
- **Card/e-money/channel rails are sandbox-only** — `/nps`'s card, e-money, and channel tabs must label themselves as PSD-4/PSD-3/rail sandbox surfaces, never implied as a live national card network, e-money issuer, or USSD operator.

**Masterclass backlog (B1-B12):** all wired as of this pass, each its own service (`docs/service-boundaries.md`'s ownership map, Section 3.5) — B1 quotes (`pis-service`), B2 ledger, B3 card, B4 e-money, B5 risk, B6 dispute, B7 NAMQR trust, B8 channel, B9 economics, B10 evidence packs, B11 policy, B12 NPS roadmap. None of these fold into another's table ownership (Section 7 standing rule).

**Full PSD/directive index** (cite exactly, never invent a determination number): PSD-1 licensing/authorisation (lifecycle/exit evidence only), PSD-3 e-money (`/emoney`), PSD-4 card (`/card` via `/nps`), PSD-6 PSO/participant authorisation (`fmi_authorisation_applications`, never auto-licence), PSD-8 administrative penalties (`fmi_penalty_notices`, not STP), PSD-9 EFT conduct (`fmi_eft_conduct_attestations`), PSD-10 fees/charges (`/economics`, Gazette 8816), PSD-11 interchange (`ips_interchange`), PSD-12 operational/cybersecurity (Deck health metadata, never a certification claim), PSD-13 SIS designation (`fmi_designations`, never auto-designate), PSDIR-9/10 cross-border CMA LV (`/sadc-rtgs`, cite-only fee schedule).

## 4c. Explainable AI (XAI) — what this platform actually implements (added 2026-09-08)

Answering directly, because it came up mid-build and the honest answer is "partially, and now more than before this pass": **yes, in a narrow, real, non-fabricated sense — automated decisions across several services carry a machine-readable reason, and the console now surfaces it. This is not feature-level model interpretability (no SHAP/LIME) — it is decision-level explainability (why did the system decide X), which is what this platform's actual automated-decision surfaces need per Appendix A3.**

### What's real and live-wired
| Surface | Mechanism | Status |
|---|---|---|
| `/risk` | `risk_alerts.rule_hits`/`vector_code`/`risk_score` — previously captured at alert-creation time but never retrievable afterward (`GET /cases/:id` didn't join to the alert). **Fixed 2026-09-08**: `risk-service`'s `GET /cases/:id` now returns `source_alert`; the console has a "Why flagged?" button per case rendering vector/score/rule-hits inline. Live-verified: real click, real fetch, real explanation rendered. |
| `/policy` | `policy_evaluations.reason_codes` (e.g. `PER_TXN_MAX_EXCEEDED`) — already returned by the API and already rendered in the console's evaluation-result Callout. No fix needed; confirmed already correct. |
| `/digital-id` | `id_verification_requests.rejected_reason` — already returned by `GET /verifications` but not displayed. **Fixed 2026-09-08**: the table now has a "Why (if rejected)" column. |
| `/ml` | Two distinct, deliberately non-conflated mechanisms (see below). **Rebuilt 2026-09-08** from a step-wizard JSON dump into a real notebook UI (Section 1.7/2.2a) that structurally separates them. |
| `card-service`, `pis-service`, `emoney-service`, `channel-service` | Also carry `reason_codes`/`rule_hits` at the data layer (grep confirmed) but have no dedicated console route yet (Section 3.5's orphaned-service note doesn't apply — these are wired into other flows, e.g. `card-service` via PIS) — not fixed in this pass; flagged here so it isn't silently missed later. |

### `/ml`'s two explainability mechanisms, and why they must never merge
This is the platform's one real "AI model" surface (`ml-sandbox-service`), so it gets the most detail:
1. **Quantitative evaluation** (`run.output.evaluation`): a real confusion matrix, accuracy, precision, recall, and AUC computed against a fixed 12-row labeled calibration set (`docs/ai-ml-sandbox-reference.md` §3.2). This answers "how trustworthy is this prediction, measured against ground truth" — the closest thing this platform has to a rigorous explanation, and it is computed, not asserted.
2. **Reviewer scorecard** (`ml_sandbox_scorecards.explainability_score` etc.): a human's qualitative 0-1 judgment call on explainability/robustness/privacy/fairness, submitted via a real form now wired into the console (previously the endpoint existed with zero UI to call it). This is a person's opinion, not a computed metric.

These share field-name roots (`explainability`, etc.) purely by historical accident, and a prior version of the auto-computed pipeline literally computed arithmetic under those same names — see `docs/ai-ml-sandbox-reference.md` §3.2's "name collision" finding, already fixed once (2026-08-31) at the data layer. The 2026-09-08 UI rebuild carries that separation into the console itself: the Evaluation panel and the Reviewer Scorecard panel are visually and structurally distinct sections of the page, each labeled with what kind of claim it is ("quantitative, computed against ground truth" vs. "human judgment, not a computed metric") — this is now enforced at the UI layer, not just the schema layer.

### What is explicitly NOT implemented (say so, don't imply otherwise)
- No feature-level model interpretability (no SHAP values, no LIME, no per-feature attribution for *why* the classifier scored a given input the way it did). The "explainability_score" field a reviewer submits is their own subjective rating of the model, not a generated explanation of a specific prediction. This is a real, named gap — a future GPU/Jupyter tier (`docs/PRD.md`) would be the natural place to add real feature attribution, not the current Postgres-backed stand-in.
- `regulatory-status-service`'s status checks are deterministic fixture lookups, not an AI decision — no explainability mechanism applies because there is no model to explain.
- `atm-service`, `infrastructure-service` have no automated decisioning at all — reference/lookup data only.

### Standing rule
Any new automated-decision surface must follow the same pattern as the fixes above: a machine-readable reason attached at write time, and a UI path to retrieve and display it — not just capture it and let it go unseen. This is Appendix A3's explainability check made concrete and enforceable, not aspirational.

## 5. Layout Patterns — What Things Should Look Like

Match the layout pattern to the shape of the task. Never default to a stacked list of panels for everything.

| Task shape | Correct pattern | Wrong pattern |
|---|---|---|
| Pick one record, act on it | **Master-detail split**: persistent list left, sticky detail pane right, updates in place | List with a detail dump appended below after a click |
| Multi-step sequential process | **True wizard**: current step fully open, completed steps collapse to a one-line summary with "Change" link, future steps hidden entirely | Every step's panel stacked and visible with a decorative progress bar on top |
| Reference/lookup table, no real actions | Table + search/filter, with **at least one primary action** (export, provision, drill-down) | Bare table behind a single "Refresh" button |
| Fleet of live, independently-changing things | **Resource card grid**, tone-bordered by status | Flat table that hides status at a glance |
| Staged pipeline (many records moving through fixed states) | **Kanban board** — columns per state, cards move between them | Single table with a "status" column and no spatial grouping |
| Watched signals monitored continuously | **Persistent rail** + canvas — fixed named items, sticky on scroll | Re-fetched list that scrolls away from view |
| Landing/marketing page | **Long-scroll editorial sections**, tiered by priority (pitch vs. reference collapsed behind disclosure) | Card-soup homepage, or single infinite un-tiered scroll |
| Sandbox compute/workspace environment (VDI, IDE, notebook, console, API tester) | **Tab-switched workspace shell** (`WorkspaceShell` + `Tabs`) — one persistent identity header, five mode panes swapped in place, VDI as the default tab (Section 2.2a) | Five separate pages/routes per mode, or one page that tries to show all five at once |

### 5.1 Bare-layout checklist (run on any page that "feels empty")
- [ ] Clear primary action, not uniform visual weight everywhere
- [ ] Designed empty state (not a blank table)
- [ ] Real hierarchy via size/spacing/grouping, not a uniform grid
- [ ] Would removing 30% of the page make it worse — or would no one notice?
- [ ] Does this deserve to be a separate page, or is it a tab/section of another one?

### 5.2 Form/field hierarchy rules
No two fields on the same panel get identical visual weight unless they carry identical consequence:
- Required fields need a visual distinguisher from optional ones
- Fields with live validation state (e.g. a running weight total) need to show that state, not just accept input silently
- A destructive action's button must never look identical to a routine one

---

## 6. Phased Implementation Plan

### Rebuild status (2026-09-08 mandate — tracked here, not a separate file)
This mandate's own six phases (design decisions → doc read → token/primitive rebuild → page-by-page rebuild → doc consolidation → verification) are distinct from the numbered "Phase 0-6" backlog below (a pre-existing, ongoing feature backlog this doc already tracked). Status of the mandate itself:

- **Rebuilt against the new primitives (Phase 3):** `/workspaces` (console) — real `WorkspaceShell` with VDI/IDE/Notebook/Console/Playground tabs; Playground is wired live against real gateway endpoints (`fetchApi`), the other four render honest not-yet-provisioned states.
- **New console pages built (2026-09-08, closing the ten-orphaned-service gap — Section 3.5):** `/risk`, `/dispute`, `/ledger`, `/policy`, `/atm`, `/infrastructure`, `/digital-id`, `/consents`, `/regulatory-status`, `/digital-trust` — all real, all wired live to their backing service via the gateway, no placeholder data. `/risk` and `/dispute` use `ResourceCardGrid` with real transition actions; the rest use table+action per Section 5. A new "Trust & identity" nav group was added to `AppShell.tsx`'s `NAV_GROUPS` for the identity/consent/trust cluster; the other six landed in "Rails & extensions." `esignature-service` gained a real `GET /signatures` endpoint it was missing.
- **Real build-breaking bug found and fixed 2026-09-09** (a good example of why this doc's own verification checklist insists on a full build, not just `tsc --noEmit`): `/workspaces` picked up a `useSearchParams()` call (closing the Lifecycle→Workspaces `?application_id=` journey link named in Section 4.1) with no `Suspense` boundary, which typechecks fine but fails Next.js's static-generation requirement at build time. Fixed by splitting the page into an outer `Suspense`-wrapped default export and an inner component — confirmed with a clean full production build afterward, not just re-reading the diff.

#### Reconciliation: external "Workspace Compute Shell build spec" vs. what's actually shipped (2026-09-08)

A detailed file-by-file build spec for the workspace compute shell was received after the shell above was already built and live-verified (Playground fully wired, VDI/IDE/Notebook/Console honest shells confirmed). Reconciled against reality rather than executed blind, since parts of it conflict with what already exists and works:

- **Rejected: splitting into `apps/web/components/workspace/*.tsx` + a new `types.ts`.** This codebase's real, existing convention (confirmed by direct inspection, not assumed) is a single flat `apps/web/components/ui.tsx` holding every console primitive as an exported function component, no default exports, no per-component files. Fragmenting just the workspace-shell primitives into their own directory would create a second, inconsistent convention for no stated functional benefit, and would mean re-authoring and re-verifying components that are already built and already live-tested — pure churn with real regression risk, against this workspace's own anti-overwork standing rule ("do the simplest thing that works, no refactors beyond what the task requires"). Decision: keep everything in `ui.tsx`.
- **Rejected: a new `/workspaces/[id]` dynamic route.** The shipped implementation opens the `WorkspaceShell` inline on the existing `/workspaces` list page (select a workspace → shell renders in place) — already live-verified end to end (provision → open → Playground real request/response). A separate detail route is a legitimate alternative IA choice, not a fix for anything broken; not worth the churn of moving already-working state management into a new route for its own sake.
- **Corrected: Playground is not "build first, pending."** It is already built and live-verified (Section 6's validation-run log above) — real 200 and real 502 responses confirmed live against `bank-simulator-service`. The spec's assumption that it still needs to be built from zero is stale relative to this session's actual progress.
- **Corrected: there is no fixed placeholder sentinel string for `endpoint_url`.** Read directly from `apps/workspace-service/src/main.ts`: `endpointUrl = \`http://workspace-service:3010/${id}\`` — always a URL pointing back at `workspace-service` itself, never a distinct "real vs. placeholder" string to pattern-match against. `ComputeSessionState.available` cannot be derived by comparing against a sentinel; it must be derived from the fact that this URL is structurally always self-referencing (workspace-service has no actual compute-provisioning logic behind it yet, per `docs/PRD.md`'s IDE/VDI gap) — i.e., `available` is currently always `false` by construction, not by checking a magic string.
- **Built (2026-09-08, second pass)** — the five follow-up polish items below, previously deferred to avoid an in-flight `ui.tsx` collision with the `CodeEditorPane`/IDE-pane visual pass (that pass has since landed, Section 1.7's IDE bullet). All five are additive polish on the already-shipped, already-verified shell, not a rebuild; `tsc --noEmit` and a full `apps/web` production build are clean, and `guard:naming` passes. Not yet re-run through a live browser check.
  - `ApiPlaygroundPanel`: HTTP method selector (and the history strip's method tags) color-coded via `.api-method-{info,accent,danger}` using existing semantic tokens (GET → `--buffr-info`, POST → `--buffr-sandbox-blue`, DELETE/PUT → `--buffr-danger`) — reuses the same reuse-don't-invent rule already applied to the response side.
  - `ApiPlaygroundPanel`: a quick-pick `<select>` of the real shipped endpoint groups (AIS/PIS/CoF/CoP/NAMQR — prefixes taken from `apps/api-gateway/src/main.ts`'s real `PREFIX_MAP`) sits above the free-text URL field.
  - `ApiPlaygroundPanel`: an in-memory (component-local `useState`, no backend persistence) last-5-requests history strip above the request line; each entry is clickable to reload that method/URL.
  - `WorkspaceShell`: an idle-timeout display in the persistent header, computed from `workspaces.idle_timeout_minutes` + `last_active_at` (there is no `expires_at` column — confirmed against `db/migrations/0061_identity_workspace_lifecycle_hardening.sql`, so this reads "idle timeout in Xm" / "idle timeout Xm ago," never a fabricated expiry date). `apps/workspace-service`'s `GET /workspaces` list query was extended to select both columns, which it previously omitted.
  - `WorkspaceShell`'s `Tabs`: a small warning-toned dot renders next to the VDI/IDE/Notebook/Console tab labels (never Playground) via a new optional `Tabs` `notAvailable` flag — `ComputeSessionState.available` is currently always `false` by construction for those four, not by a placeholder-string check (per the corrected note above).

#### Validation-run log (2026-09-08) — what was actually exercised, not just typechecked

Method: every relevant backend service (`risk`, `dispute`, `ledger`, `policy`, `atm`, `infrastructure`, `digital-id`, `consent-manager`, `regulatory-status`, `pki`, `certificate`, `esignature`, `workspace`, `bank-simulator`) was run directly against the real local Postgres (`docker compose`'s existing `postgres` container, migrations already applied), the real `gateway` was run on its real port, and `apps/web`'s dev server was pointed at it. Pages were then driven with the `claude-in-chrome` browser tool — real navigation, real clicks, real network calls — not curl-only.

**Confirmed working end-to-end (real click or form submit → real backend write → real UI update), in a live browser:**
- `/risk` — case list renders real `risk_cases` rows; clicked an `IN_REVIEW` transition button live, confirmed the row and KPI updated.
- `/dispute` — case list renders real `dispute_cases`; clicked a `REVIEW` transition button live, confirmed the row and "Awaiting decision" KPI updated.
- `/ledger` — renders real `ledger_accounts` (4 seeded rows, correct balances/codes).
- `/policy` — renders real `policy_definitions`; clicked "Evaluate" live, got a real `ALLOW`/`DENY` decision back from `policy-service` (confirmed both branches via curl: under-cap → `ALLOW`/`SANDBOX_DEFAULT_ALLOW`, over-cap → `DENY`/`PER_TXN_MAX_EXCEEDED`).
- `/atm` — renders real `atm_terminals` (4 seeded rows).
- `/infrastructure` — renders real `usf_towers` and `usf_coverage_gaps`.
- `/digital-id` — renders a real `id_verification_requests` row (`VERIFIED`).
- `/consents` — renders real `consent_requests`; clicked "Grant" live on a freshly-created `REQUESTED` row, confirmed it flipped to `GRANTED` with the button changing to "Revoke."
- `/regulatory-status` — renders real `regulatory_status_checks` (5 seeded rows).
- `/digital-trust` — renders real data on all three tabs (`pki-service` accreditations, `certificate-service` certificates, `esignature-service` signatures); clicked the "Certificates" tab live and confirmed it swapped to real certificate data.
- `/workspaces` — re-verified: provisioned a real workspace live, opened its `WorkspaceShell` (VDI tab renders the honest "Not connected" empty state, not a fake stream), switched to Playground, sent a real request against a down service (`GET /bank/stats` before `bank-simulator-service` was started) and got a real `502 upstream_unavailable` rendered in the response panel, then started `bank-simulator-service` and re-sent the same request live, getting a real `200` with real data (`223` accounts, `1700` transactions).

**Real bugs found and fixed during this pass:**
- `apps/workspace-service` and the newly-run backends need `DATABASE_URL` pointed at the actual local Postgres port — not a code defect, a local test-harness setup detail, noted here only because it produced a real `role "buffr" does not exist` 500 the first time and is worth remembering for the next person running these services outside Docker.
- **Test-harness artifact, not a product bug, documented so it isn't rediscovered:** repeatedly navigating this browser tool to the *exact same URL* (no query-string change) served a stale/cached render on `/atm`, `/ledger`, `/infrastructure`, `/dispute`, `/digital-id`, `/regulatory-status`, and `/digital-trust` on first or second visit, showing 0 rows even though the real backend had real data (confirmed via direct curl to the same endpoint returning correct data throughout). Appending a changing query string (e.g. `?cb=<n>`) to force a genuinely fresh navigation resolved it every time, and the underlying page/component code was confirmed correct by inspecting it directly — no code fix was needed or made for this.
- No real application-code defect was found in any of the ten new pages or their backing endpoints during this pass.

**Not yet verified even after this pass (real gaps, not resolved by this run):**
- `/ledger`'s `POST /journals` (posting a journal entry) and `POST /reconciliation/runs`/`breaks` were not exercised — the page is read-only (accounts list) and has no UI for these write paths yet. If a future pass adds journal-posting UI, exercise it before calling it done.
- `/digital-trust`'s write paths (`POST /pki/accreditations`, certificate issuance, signature creation/verification) were not exercised through the UI — the page is read-only (three list tabs); only the existing seed rows were confirmed to render.
- **Update 2026-09-15:** `/digital-trust` OPERATOR write UI shipped (accredit / issue / sign); REGULATOR stays read. `/digital-id` and `/consents` gained create/share UX; `/dpi-journey` stitches identity→consent→DigiNam. DigiNam/DPI smoke scripts under `scripts/`.
- `/atm` and `/infrastructure` are read-only pages with no write actions in the UI at all — nothing to exercise beyond the list rendering already confirmed.
- Gateway-mediated CORS/preflight behavior was exercised implicitly (every browser call above went through the real gateway cross-origin from `localhost:3100` to `localhost:3000`) but not stress-tested (concurrent requests, large payloads).
- No test suite exists for any of these ten endpoints or the new `esignature-service GET /signatures` route — verification here was manual/interactive, not automated regression coverage. See the sub-step checklist immediately below.

#### Concrete sub-step checklist — what "done" actually still requires, per route/service

This is the explicit gap between "code exists, compiles, and was manually exercised once" and "verified working" the mandate asked for — tracked here, not implied.

| Area | Sub-steps still required |
|---|---|
| `risk-service` | **Fixed 2026-09-08:** `POST /alerts` now validates `risk_score` is a number in `[0,1]` before insert and returns `{error: "risk_score_must_be_a_number_between_0_and_1"}` instead of a raw Postgres `numeric field overflow` 500 (confirmed the schema itself, `NUMERIC(5,4)`, is correct — it matches `card-service`'s same 0-1 convention; no schema change was needed, only the missing application-layer guard). Live-verified: out-of-range and negative values rejected cleanly, valid values (e.g. `0.85`) still insert correctly. Still open: add an automated test for this, and for the `/cases/:id/transition` allowed-status list. |
| `dispute-service` | Add an automated test for the `TRANSITIONS` state machine (`INTAKE→EVIDENCE→REVIEW→DECISION→...`) including rejected/invalid-transition attempts (not just the happy path exercised manually here). |
| `ledger-service` | No UI exists yet for `POST /journals` or the reconciliation endpoints — decide whether `/ledger` needs a journal-posting or reconciliation-run panel, or stays read-only by design (state the decision, don't leave it implicit). Add a test for double-entry balance validation. |
| `policy-service` | Add a test asserting the DENY path's `PER_TXN_MAX_EXCEEDED` reason code, and a test for what the UI does when `policy-service` itself is down (the form's error path was not exercised — only the down-then-up cycle on `/workspaces`' Playground against a different service). |
| `atm-service` / `infrastructure-service` | Both are list-only in the UI; no sub-steps beyond adding a smoke test for `GET /terminals` / `GET /towers` / `GET /coverage-gaps`, since there's no write path to verify. |
| `digital-id-service` | Add a test for the hashing-before-insert claim in the page's own description (verify no raw document number ever appears in `id_verification_requests` or any API response) — asserted in docs, not automatically checked in code. |
| `consent-service` | Add a test for the deny/revoke paths (only grant was exercised live here) and for the `consent_data_shares` append-only audit trail this service's design depends on. |
| `regulatory-status-service` | List-only in the UI; add a smoke test for `GET /checks`. |
| DigiNam PKI cluster (`pki`/`certificate`/`esignature`) | **Closed 2026-09-15:** OPERATOR write on `/digital-trust`; `scripts/diginam-smoke.sh` covers issue/sign/verify. |
| `workspace-service` + Playground | Add a smoke test confirming the Playground's error-path rendering (502/`upstream_unavailable`) matches what was manually observed here, so a future backend change doesn't silently break that error UI. |
| All ten | None have any automated (CI-run) test today — every confirmation above was a manual, interactive verification in this one session, not a regression-safe check. This is the same structural gap Section 8's Group 13 (`M91 — committed regression test suite`) already names as a priority-2 backlog item; these ten services are now part of that same gap, not a new one. |
- **Not rebuilt in this pass (existing markup untouched)** — enumerated against Section 3.5's route map exactly (the sole route-of-record, formerly `docs/sitemap.md`), not summarized, so no route is silently dropped from tracking:
  - **Console** (15 of 17, all but `/workspaces` and `/`): `/apply`, `/lifecycle`, `/tpp`, `/nps`, `/namqr`, `/dlt`, `/ml`, `/tokenisation`, `/economics`, `/nps-roadmap`, `/data`, `/marketplace`, `/institutions`, `/observation`, `/audit`, `/notifications`. Spot-checked live (`/apply`, `/lifecycle`) — both render without error using their existing markup; no rebuild was done and none was needed to confirm they aren't broken, but neither was re-authored against Section 5's patterns in this pass. `/` (home) got a real, live-verified update in this pass — not a full rebuild, but not untouched either: its `TILES` array now includes all ten new routes (Section 3.5), persona-filtered the same way as every existing tile, confirmed live in-browser that the new tiles render for the FINTECH persona's "More" disclosure.

  These already consume the shared primitives in `ui.tsx`/`globals.css` (which this pass updated for tokens/violet-retirement), so they inherit the token-level fixes automatically, but their markup/layout was not re-authored page-by-page against Section 5's patterns in this pass. This is the honest remaining scope — see `docs/DESIGN_SYSTEM.md`'s own standing rule (Section 7 rule 3) for the pattern each should follow when next touched, and treat every unrebuilt page as still owing a Section 5.1 bare-layout check before being called "done" under this system.
- **`apps/marketing/app/globals.css`:** not touched in this pass — no marketing-specific token/class change was required by the Phase 0 decisions (marketing shares console's blue accent and type system unchanged), but it has not been re-verified line-by-line against Section 1.

### Phase 0 — Foundation lock-in (prerequisite for everything else)
- [x] Publish this document as `docs/DESIGN_SYSTEM.md`, single source of truth
- [ ] Build `TokenReferencePage` — live-rendered swatch/type/component reference so nobody hand-rolls values again
- [ ] Extend copy/style lint guards to catch drift (unauthorized colors, fonts, spacing)

### Phase 1 — Finish what's structurally started
- [x] Console: real breadcrumbs under the section eyebrow (closed 2026-09-09, Section 3.1)
- [ ] Console: fold remaining hand-rolled `.field` divs into the `Field` primitive
- [ ] Console: `nps` demo rails → tabbed rail-picker; `economics` → inline row actions
- [ ] Console: `audit` → date-range filter + pagination

### Phase 2 — New console surfaces (developer-experience completeness)
- [x] `CredentialsPanel` — API key management. Built 2026-09-09: `/credentials` route, wired live to identity-service's real `api_keys` table (create/list/revoke). Now linked from `AppShell.tsx`'s Operate nav group, alongside Workspaces.
- [ ] `IntegrationPicker` — guided integration-path chooser
- [ ] `RolesGlossaryPanel` — persistent in-console glossary
- [ ] `TokenReferencePage` finalized and linked from console nav

### Phase 3 — Regulator oversight completeness
- [ ] `PortfolioOverview` — fleet-level dashboard across all applications
- [ ] `ComplianceControlsPanel` — policy/permission/approval-artifact tracking
- [ ] Cap-breach frequency view across full cohort (not per-application only)

### Phase 5 — Full coverage sweep
- [ ] Audit every marketing page never scored (`/how-it-works`, `/eligibility`, `/open-banking`, `/reglens`, `/partners`, `/success-stories`, legal pages)
- [ ] Re-run the bare-layout checklist (Section 5.1) against every page marked "Done" more than one phase ago, to catch drift

### Phase 6 — Verification discipline (applies to every phase above)
- [ ] Type-check + full production build after every batch of changes
- [ ] Run all copy/style/security lint guards
- [ ] Live browser pass reading rendered DOM text (not screenshot-only) for any loading/async state change
- [ ] Update this document's checklists in the same change that closes an item — never a separate follow-up

---

## 7. Standing Rules (apply to all future work)

2. **No component without a job.** Before building anything, answer: what does it do, which persona needs it and when, what breaks if deleted, does its visual weight match its importance. If you can't answer the first two concretely, don't build it yet.
3. **Match layout to task**, per Section 5's table — don't default every page to a stacked panel list.
4. **Trace the journey before auditing a single page** — Section 4's journeys are the current authoritative map; update them when routes change.
5. **Reuse before inventing** — check Section 2.1/2.2 before creating a new primitive.
6. **Verify beyond compiling** — a page that type-checks and builds is not evidence it renders or behaves correctly.
7. **The accent-stripe is the only hierarchy device** (Section 1.5). Do not invent a second "this matters" signal per page.
8. **SOC 2-driven UI constraints — every control row from the retired `docs/soc2-control-matrix.md`, individually accounted for (mapped to a specific UI element, or explicitly marked as having none):**
   | Control | Owner service | UI mapping |
   |---|---|---|
   | CC6 Access control | `identity-service` | Any page/action gated to `HOST_OPS`/`REGULATOR`/`PLATFORM_ADMIN` must visibly reflect MFA/session state, not silently allow or 403. Constrains: the console session-state banner (Section 3.1's target addition), `CredentialsPanel`, `ComplianceControlsPanel`. |
   | CC7 Change management | gateway + CI | **Backend/process control, no UI surface** — migration gate + `docs/schema.md` review, not rendered anywhere in the product. |
   | CC8 Risk | `observation-deck-service` | Breach alerts. Constrains: the Observation Deck's breach-alert view (`/observation`) and the new `/risk` page — a breach alert and a risk-service case are two different things and must not be visually conflated into one alert stream. |
   | PI1 Privacy | `synthetic-data-service` | Any data-preview UI (`/data`, scenario personas, fault-injection accounts) must never present a record in a way that could be mistaken for real customer data — a persistent "synthetic" label wherever account/customer-shaped data renders, not just page-level copy. |
   | A1 Availability | compose / K8s | Any live-status display (Observation Deck, workspace status, NPS FMI health) must be capable of showing a real degraded/unavailable state, never only "all green." Ties to the tri-state fidelity badge specified for `/institutions` (Section 4). |
   | Audit immutability | `audit-service` + DB RLS | `/audit` and any `evidence_*`-backed view must never render an edit/delete affordance on a logged event, not even a disabled one implying the capability exists. Constrains `/audit`'s pending date-range/pagination work (Section 6 Phase 1). |
   | OB consent | `oidc-service` | `/tpp`'s consent step must display actual granted scopes and OAuth/PKCE state, not just a pass/fail. |
   | AIS evidence | `ais-service` | `/tpp`'s AIS tab must show real account/balance/txn reads as evidence, attributed to this service specifically. |
   | PIS evidence | `pis-service` | `/tpp`'s PIS tab must show payment orders + status log, attributed to this service. |
   | CoF evidence | `cof-service` | `/tpp`'s CoF tab must show `cof_audit_logs`-backed results, attributed to this service. |
   | CoP evidence | `cop-service` | `/tpp`'s CoP tab must show `cop_audit_logs`-backed results, attributed to this service. |
   | Namclear ACH | `namclear-service` | `/nps`'s ACH path view must show real `namclear_*` batch/net-position state. |
   | IPS instant | `ips-service` | `/nps`'s instant path view must show real `ips_*` irrevocable-push/confirmation state. |
   | NISS RTGS | `niss-service` | `/nps`'s settlement view must show real `niss_*` entries with `balance_after`, never a synthesized total. |
   | FMI PSD artefacts | `regulator-workflow-service` | `/observation`'s Directives tab (PSD-6/8/9/13 artefacts) must never imply an auto-licence or auto-designation — same non-goal as the exit-certificate rule above. |

   The common thread across the last eight rows: **evidence attribution** — no exit-pack or evidence-listing UI (`ComplianceControlsPanel`, `PortfolioOverview`, the lifecycle exit panel, `/tpp`, `/nps`) may present evidence as if from one undifferentiated "the platform" source; every artifact must show which service actually produced it.
9. **Naming rules live in `docs/naming-conventions.md`, referenced here, not duplicated.** That file is load-bearing (`npm run guard:naming` reads it directly to check for doc drift, and workspace `CLAUDE.md` §1.4 points at it) and stays the canonical source for service/table/API-path naming and the console-route-to-gateway-prefix rule (its new §1.5). This document's Section 3.5 route table must stay in sync with it — if a new route's naming doesn't match its gateway prefix per that rule, that is a defect in Section 3.5 or the code, not a case for inventing a new naming exception here.

---

## 8. Backlog & Implementation Goals (superseded `docs/open-questions.md`, fully reproduced)

`docs/open-questions.md` (the 160-item gap/journey audit backlog) has been resolved into the plan below and the source file deleted (`git rm`) — this section is now the only copy, not a second backlog alongside a kept file. Reproduced faithfully, not thinned. **Note on Group 2/B12 and the workspace compute shell (Sections 1.7/2.2a):** B12 ("real per-workspace compute") shipped for the VDI mode on 2026-09-16 (Docker/code-server container per workspace, migration `0074`) — the VDI pane is live, not shell-only. IDE and Console remain shell-only (no editor/terminal backend wired at all); Notebook is real but limited to one fixed pipeline. **Note on Group 12:** the regulator/business-strategy outreach tracker this group describes lives outside `docs/` — it is not a build task and not itself a document this repo tracks. This section keeps its text for completeness/traceability only; the tracker itself is not here.

### How to read this
- **[VERIFY]** — Already decided/built per the 2026-09-01 pass. No new decision needed. Goal = confirm it's still true and add a regression check.
- **[BUILD]** — Genuinely open, unblocked, buildable now. Goal = a scoped implementation task.
- **[DECIDE]** — Needs a human product/policy call before any code. Goal = get the decision made, then it becomes a BUILD.
- **[EXTERNAL]** — Outside Buffr's unilateral control (regulator relationships, partner outreach). Tracked, never gating.

### Group 1 — Authentication & Identity (A1–A10)
**Status:** Mostly [VERIFY]. Identity provider is the IdP, API keys exist for M2M, observer is a scope not a role, session TTL is 24h.
**Remaining real work:**
- [BUILD] **A7 — Auth hard-cutover switch.** Goal: build the actual toggle path — set `SANDBOX_ALLOW_HEADER_TRUST=false` end-to-end, confirm every money-path/org-scoped service still functions with Bearer-only auth, document the cutover runbook. Trigger: first host integration request, not a fixed date.
- [BUILD] **N94 — Org-spoof fail-closed test.** Goal: turn `scripts/n94-org-spoof-smoke.sh` from a documented probe into an automated CI assertion that fails the build if spoofing succeeds when `SANDBOX_ALLOW_HEADER_TRUST=false`.
- [VERIFY] A9 (auth_method on audit_events), A1–A6, A8, A10 — confirm still true against current schema/code, add to regression suite.

### Group 2 — Workspace Isolation (B11–B20)
**Status:** Mostly [DECIDE, already decided] — shared-seed model, synchronous provisioning, synthetic-only rule are locked. **Updated 2026-09-16:** B12 (real per-workspace compute) is partially shipped, not fully open — `apps/workspace-service/src/main.ts` provisions a real Docker/code-server container per workspace (migration `0074`), and the VDI console tab is live against it. What's still open is narrower than "real compute" as a whole:
**Remaining real work:**
  1. Security review of the current single-host Docker-socket-per-workspace model vs. K8s namespace-per-workspace vs. a managed sandbox-compute vendor for scaling past one host (deliberately not decided yet — this needs its own spike, not a rushed add)
  2. IDE/Console tabs still have no real editor/terminal backend at all (not just "not scaled yet") — wiring those is separate follow-on work, not blocked on the orchestrator decision above
  3. Define the migration path for existing shared-seed workspaces to opt in (per B11)
- [BUILD] **B14 — Enforce one-workspace-per-application as a hard constraint** (currently just a convention). Goal: add a DB constraint or service-layer check.
- [VERIFY] B13 (idle-timeout sweep), B15–B20 — already built/decided, confirm and regression-test.

### Group 3 — Reference Bank (C21–C28)
**Status:** Mostly closed/decided.
- [BUILD] **C26 — Error taxonomy mapping against real Namibia Open Banking Standards.** Goal: audit every error response in `oidc-service`/`bank-simulator-service` against the actual published standard's error codes, close gaps incrementally as found — track as a running checklist, not a one-time task.
- [EXTERNAL/tracked] C33 (realism reviewed by a real bank) belongs with D33 below — same question.

### Group 4 — Synthetic Data (D29–D36)
**Status:** Several genuinely open, not just decided-deferred.
- [DONE] **D35/D36 — PII-attestation gate against the seed itself.** **Built 2026-09-16:** `POST /synthetic/pii-attestation/run` (`apps/synthetic-data-service/src/main.ts`) scans owned `synthetic_customers`/`merchants` directly and `bank-simulator-service`'s `transactions` over its existing HTTP endpoint for three pattern classes (Namibian-ID-shaped 11-digit sequences, Namibian-mobile-shaped numbers, email addresses), stores a signed (sha256) artifact in the new `pii_attestations` table (migration `0075`), and exposes `GET /synthetic/pii-attestation/latest`. Console surface on `/data`. Verified live: an empty org passes trivially; a seeded record containing an ID/phone/email pattern is correctly flagged.
- [BUILD] **D31 — Publish scenario personas in `docs/marketing.md`.** Goal: one doc PR listing the named personas (credit-scoring, SME cashflow, multi-bank PFM) publicly.
- [EXTERNAL] D33 — get an actual bank to review seed distributions. Track as an ask for the BoN/NAMFISA/CRAN relationship-building track (Group 12).
- [BUILD] **D34 — Cross-check seed against FSCA survey gaps** in `docs/ai-ml-sandbox-reference.md`. Goal: one review pass, produce a gap list, feed back into D29's realism KPI work.

### Group 5 — Marketplace (E37–E43)
**Status:** All decided, low residual risk.
- [BUILD] **E39 — Test-in-Sandbox pre-loading vendor context.** B12's real compute has shipped (Docker/code-server VDI, 2026-09-16) — this is now unblocked; re-scope as its own wiring task rather than staying parked on B12.
- [FIXED 2026-09-09] **E43a — Scorecard cross-org tenancy leak.** `GET /scorecards` (`apps/marketplace-service/src/main.ts`) had no `org_id` filter on either query branch — any org could read every other org's evaluation scorecards for a listing, a Wiebe-schema tenancy-rule violation (every operational query must filter by `org_id`, per `CLAUDE.md`), not a missing feature. Fixed to scope by the requesting org, matching the existing `GET /listings`/`GET /challenges` pattern in the same file. Verified live with two different `x-org-id` values against the same listing.

### Group 7 — Observation Deck (G52–G59)
**Status:** Mostly built/decided.
- [DONE] **G58 — CSV export from the Deck.** **Built 2026-09-16:** "Export CSV" button on the Case queue panel (`apps/web/app/(console)/observation/page.tsx`), same client-side `downloadCsv` pattern as the audit page.
- [VERIFY] G57/R123/W154 — the multi-supervisor disagreement escalation path (Buffr ops convenes joint review) is decided but has never been exercised. Goal: write the actual runbook so it's not just a stated policy.

### Group 8 — Track Assignment & Eligibility (H60–H66)
**Status:** Mostly decided/external.
- [EXTERNAL] H60 — pitch Notification track to a supervisor. Track in Group 12.
- [BUILD] **H64 — SLA measurement is built (reporting only); consider whether to surface it to case officers as a queue-priority signal** (not enforcement, just visibility). Small UI addition once `PortfolioOverview` (Section 2.3) exists.
- [VERIFY] H62/H63 (advisory-only labeling) — confirm the disclaimer string is actually rendered in every eligibility-snapshot-consuming UI surface, not just the API response.

### Group 9 — Exit Pack & Licensing Boundary (I67–I72)
**Status:** Strongly closed — this is the most mature area of the backlog.
- [VERIFY] Run `never-auto-licence-audit.sh` as a required (not optional) CI gate if it isn't already blocking merges.
- [BUILD] **I69 — Amendment-after-issuance flow.** Decided (revoke + reissue, never mutate) but confirm the UI actually surfaces `superseded_certificate_id` clearly to a viewer, not just in the API payload.

### Group 10 — Non-Goal Enforcement (J73+)
Fully closed via CI guards. No action — just keep the guards in the required CI path as the codebase grows.

### Group 11 — Cross-Border / GFIN (K76–K79)
**Status:** Schema-ready, zero outreach done.
- [EXTERNAL] K79 — Bank of Botswana outreach. Track in Group 12. Don't build anything further here until there's a real counterpart.

### Group 12 — Regulator Relationship & Business Strategy (L80–L87, T133)
**Status:** All [EXTERNAL], all non-gating by standing rule.
**Consolidated goal:** Maintain a single living outreach tracker (lives outside `docs/`, not a build task) covering:
- BoN Innovation Hub — shared-infrastructure pitch meeting
- NAMFISA — next cohort sector/date confirmation
- CRAN — ICT sandbox policy engagement, postal/USSD rail cases
- Bank of Botswana — bilateral pilot conversation
- Hosts (FNB, Bank Windhoek, Standard Bank, Nedbank, NamPost) — marketplace/procurement relationship status

### Group 13 — Operational Readiness (M88–M93)
**Status:** Partially real gaps.
- [BUILD] **M91 — Committed regression test suite.** Goal: start with the highest-risk paths (auth cutover, payment idempotency, exit certificate issuance) — don't attempt full coverage at once.
- [BUILD] **M90 — Staging environment + real integration tests.** Currently CI only runs static checks (schema/licence/nampost/naming/typecheck). Goal: stand up one staging environment, wire at least a smoke-test suite against it.
- [DECIDE] **M92 — Shared Nest logger package.** Deliberately deferred until a second service duplicates enough logic. Goal: revisit trigger condition each quarter, don't extract prematurely.

### Group 14 — Data Model & Tenancy (N94–N97)
**Status:** Mostly verified/closed. N94 ties to Group 1's build item above.

### Group 15 — Cross-Cutting Process (O98–O100)
- [BUILD] **O100 — Full implemented/designed-only/not-started audit pass.** This is exactly what the resolution plan plus this design-system doc should produce once both settle. Goal: after Phase 5 of the design-system overhaul, run one comprehensive pass classifying every PRD claim into those three buckets.
- [DECIDE] **O98 — Competitive scan re-run cadence.** Goal: set an explicit cadence (suggest annual) rather than leaving it undefined.

### Group 16 — Persona Journeys (P101–X159)
Most reduce to answers already given elsewhere (G53/G54 for visibility, G57 for disagreement). Real, unresolved gaps:
- [DONE] **W152/X158 — Evaluation cancellation / accept-decline gate** on the host-bank↔vendor flow. **Verified 2026-09-16:** `apps/marketplace-service/src/main.ts` already has `POST evaluation-invites/:id/accept|decline|cancel`, and `apps/web/app/(console)/marketplace/page.tsx` already wires accept/decline/cancel UI (with reason capture) to them. Closed — this backlog line was stale.
- [DONE] **T137/X160 — Authorization gate for operator-scoped actions** (emergency-stop, case-officer reassignment, org export). **Verified 2026-09-16:** `requirePlatformAdmin()` now correctly gates all three (`packages/auth/src/index.ts` — the header-trust/role-domain bugs that made the gate bypassable are fixed; see Group 1), and `apps/web/app/(console)/platform-admin/page.tsx` has the console surface for all three. Case-officer reassignment now also writes an audit row (`sandbox_application_status_log`), matching its siblings. Closed.
- [DECIDE] **X159 — "Act as" impersonation.** Deliberately not building — confirm this stance holds; if a support workflow later needs it, it must ship as its own audit-event type per T137's pattern, never silently.
- [VERIFY] Everything else in P–X — confirm the stated decisions (G53/G54/G57 references) are actually implemented as UI behavior, not just documented as intent.

### Group 17 — Full Journey Mapping gaps (added 2026-09-09, from Section 4's replacement)
The prior Section 4 was five arrow-diagrams; it's now a full screen-by-screen trace per persona (Section 4.0-4.8). Several real gaps surfaced by that exercise weren't tracked anywhere as concrete build items before — they're rows here now, using the next free letter code (`J`) so they don't collide with the existing scheme.
- [DECIDE] **J161 — Wait-state messaging.** Every "waiting for someone else to act" screen (innovator awaiting regulator review, vendor awaiting bank decision, host awaiting a regulator decision) currently shows nothing or an inconsistent ad hoc message. Goal: decide one honest pattern ("no estimated timeline available" is the truthful default absent real SLA data) and apply it identically across all three — a Section 4.8 cross-journey consistency item, not three separate fixes.
- [DONE] **J162 — "Request more info" as a distinct innovator-visible state.** **Built 2026-09-16:** `/lifecycle`'s application detail now shows a distinct warn-tone `Callout` when `info_requested_at` is set (with the timestamp), plus a "Request more info" / "Mark info received" action pair wired to the existing backend flow — driven by the same shared console all personas use in this demo.
- [BUILD] **J163 — Guided first-run for a freshly-provisioned workspace.** Today an innovator gets a bare `WorkspaceShell` with no walkthrough. Goal: a lightweight onboarding checklist component (which mode to try first — Playground, since it's real — and why), not a full product tour framework.
- [BUILD] **J164 — Friendlier fault-injection signal.** When an innovator's test call hits a deliberate fault-injection scenario (e.g. `consent_expired`), the response's `error_behavior` metadata is real but not surfaced in an obviously-intentional way. Goal: a small inline badge/callout on the response viewer ("This is a deliberate test scenario, not a bug") wherever `error_behavior` is present in a response.
- [BUILD] **J165 — Idle-timeout warning must reach the innovator.** The idle-timeout sweep (B13, already `[VERIFY]`d in Group 2) exists server-side; confirm a warning actually surfaces client-side before a workspace is reclaimed, not just logged. Goal: a toast/banner triggered by a `sessionExpiring`-style signal, analogous to the existing `sessionExpired` banner in `AppShell.tsx`.
- [DECIDE] **J166 — Innovator-facing supervision transparency panel.** A fintech under active supervision has no in-product view of "you are being observed, here's what's visible to your regulator." Goal: decide the scope (a static explainer vs. a live-data panel) before building — this is a product-trust decision, not just a UI gap.
- [BUILD] **J167 — Structured rejection-reason taxonomy.** Both application rejection (innovator journey, Stage 7) and exit-certificate rejection (regulator journey, Stage 5) currently use free-text reasons. Goal: one `type_definition` domain for rejection reason codes, shared across both surfaces, plus a clear "can I re-apply" statement in the UI.
- [DECIDE] **J168 — Internal approval gate before a host starts an evaluation.** No UI exists for a budget/sign-off step; unclear if every bank's procurement process needs one. Goal: a product decision first, then a UI gate only if the answer is yes.
- [BUILD] **J169 — Clone a test config across shortlisted vendors.** A host comparing 3 vendors currently configures each evaluation independently, no fair-comparison guarantee. Goal: a "clone this scenario config" action on an existing evaluation.
- [DECIDE] **J170 — Explicit sandbox-to-pilot handoff statement.** Nothing in the product currently marks where Buffr Sandbox's responsibility ends and a real pilot begins. Goal: state this explicitly in the host's evaluation-decision UI ("evaluation ends here — pilot handoff is between you and the vendor directly") rather than leaving it implicit.
- [BUILD] **J171 — Vendor listing DRAFT-state clarity.** Confirm whether `StatusBadge` alone communicates a listing's moderation state to a vendor, or whether additional copy is needed during `DRAFT`.
- [BUILD] **J172 — Aggregate vendor-facing analytics.** Vendors see per-evaluation feedback only; no aggregate view (listing views, evaluations completed) exists. Goal: one summary panel on the vendor's own listing page.
- [BUILD] **J173 — A real Platform Operator console surface.** This is the least-built journey of all five — operator-scoped actions (emergency-stop, case-officer reassignment, regulator onboarding) exist only as bare API endpoints today, with `T137/X160`'s access-control gap making this doubly urgent (an unguarded, UI-less, highest-privilege surface). **Corrected 2026-09-09:** org data export does not exist at any layer (no endpoint, no UI) — a prior draft claimed the endpoint existed; it doesn't, so this needs both a backend endpoint and a console surface, not just the latter. Goal: build the actual console pages, not just the auth gate — the gate alone doesn't make the actions usable.
- [BUILD] **J174 — RegLens scaffold is not a real agent.** `apps/reglens-service`'s `POST /runs` inserts a hardcoded fake finding ("Scaffold finding — replace with agent output") on every run — it never performs real corpus analysis, though `service-boundaries.md`/`prd.md` reference a full agent/corpus port as a follow-on. This was found in code with no numbered backlog entry anywhere, making it invisible to anyone reading this doc's own gap list. Goal: port the real agent/corpus pipeline from the sibling `../reglens` project — real, multi-week feature work depending on that separate project, not a wiring fix; this entry exists to track the gap, not to schedule the port.
- [BUILD] **J175 — Post-event host summary.** Undefined what a host sees on their dashboard after an event closes (retention-policy notice? summary stats? nothing?). Goal: decide and build one real post-close screen state.

### Consolidated Priority Order (next 90 days)
**Status as of 2026-09-16:** items 2 (M91 half only — M90 staging is still an infra/deployment
decision, not code), 3, 4, 5, and 7 are DONE — see their Group entries above.
Remaining:
6. **A7 + N94 — Auth cutover path + spoof test as CI gate.** N94 is DONE (real
   assertion + CI job, see Group 14). A7 itself is DONE
   (2026-10-14, gap G-006): header trust is off unless `SANDBOX_ALLOW_HEADER_TRUST` is exactly
   `true`, and production start-up refuses to run with it on (`packages/auth/src/boot-guard.ts`).
- **M90 — Staging environment.** Still open: standing up a real staging
  environment (where it runs, whose credentials, ongoing cost) is a
  deployment/infrastructure decision needing explicit sign-off, not something
  to provision unilaterally. M91 (the regression suite itself) is done.
9. **Group 12 outreach tracker** (business-side, run in parallel, non-blocking)

The remaining ~25-item UX/journey backlog (most of Group 16's P101–X159,
except W152/X158/T137/X160/J173 above) stays open — individually-scoped
feature work, not wiring fixes. **Updated 2026-09-16:** B12 (real
per-workspace compute) shipped for VDI — see Group 2 — so it's no longer a
blanket-open item; what remains is the narrower Docker-socket-vs-K8s-vs-
managed-vendor scaling decision (Group 2) and wiring IDE/Console to a real
backend (separate follow-on, not blocked on that decision).

Everything else stays exactly as decided in the 2026-09-01 pass — no new decisions needed, just periodic [VERIFY] re-checks as the codebase evolves.

## 9. Appendix: How to evaluate any page against this system

**Phase 4 decision:** the audit *method* from the retired `docs/ux-audit-method.md` survives here, generalized and stripped of every reference to the old (now-discarded) visual system. Its accumulated violation log, coverage-tracking tables, and old-system-specific findings do not survive — they described fixes to a system this mandate tore down. Any journey-level or product-truth fact from that log that is still true independent of visual design has been re-homed to Section 8 (Backlog & Implementation Goals) or this document's own Sections 3/4. Run this method on any page in this system, old or new.

### A0 — Journey mapping (run before auditing any single page)
A page can pass every check below in isolation and still fail as part of a flow. Before auditing one page: name every persona who passes through its journey and the one path each actually takes; at every screen ask whether the page knows who's looking (a shared action row built for "every possible next step" is a failure even if every link works); check every handoff between screens, not just the screens themselves (what does the user see immediately after publish/submit/apply?); compare sibling routes that do structurally the same job (e.g. `organizer` vs. `judge`) and confirm the same protections were applied to all of them, not just the first one built; log journey-level findings as their own items, distinct from single-page findings, even when the fix is a product decision rather than a code change.

### A1 — Component intentionality (Jobs-to-be-Done)
For every component on a page, answer: (1) what job is this doing, concretely — not "shows some data"; (2) which persona needs it and when — not "users"/"everyone"; (3) what breaks if you delete it — not "not sure"; (4) does its visual weight match its importance (a destructive action must look heavier than a routine one). Failing (1)-(3) makes a component a candidate for removal or redesign from scratch, not a polish pass.

### A2 — Nielsen's 10 usability heuristics
Standard heuristic scan, 1 (severe violation) to 5 (no violation): visibility of system status; match between system and real world; user control and freedom; consistency and standards; error prevention; recognition over recall; flexibility and efficiency of use; aesthetic and minimalist design; help recognizing/recovering from errors; help and documentation.

### A3 — AI/automation trust and feedback pass
For every AI/automation-driven element (HITL actions, risk flags, ML scorecards, automated screening): explainability (can the user tell *why*, not just *that*); control (can the user pause/override/stop mid-flight — a visible stop for anything autonomous); trust calibration (does the UI over/under-state confidence — a bare score with no context invites over-trust); feedback loops (does a human override get visibly acknowledged, or vanish); persistent status for anything async (not a toast that disappears).

### Severity scale
1 Broken (data loss, irreversible action without confirmation, core task impossible) · 2 Frustrating (possible but slow/confusing/workaround-requiring) · 3 Rough (works but inconsistent or contradicts stated intent) · 4 Minor (cosmetic only) · 5 Clean (note what's working so fixes elsewhere don't regress it).

### Bare-layout checklist
See Section 5.1 — run identically here; not duplicated.

### Cadence
Run A1 on any new component before it ships. Run A2+A3 on a rotating subset of pages until full coverage. Re-score fixed items rather than deleting history of what was wrong and what fixed it.

### A4 — Anti-generic ("AI slop") guardrail (run on any new form/page)
An LLM's unprompted defaults regress to the mean of its training data — checkable markers: Inter/Roboto/Arial with no intentional pairing; a purple-to-blue gradient hero used decoratively; vague superlatives with no product noun; identical border-radius/padding on every element regardless of importance (the most persistent marker — it survives even a correct token set); missing motion, or one generic fade-in applied uniformly. Before shipping any new page or form:
1. Point at `brand/tokens.css` and the app's relevant `globals.css` section explicitly — never let a new component pick its own ad hoc spacing/radius/border values.
2. No two form fields on the same panel get identical visual weight unless they carry identical consequence (Section 5.2).
3. Every step/wizard uses the `StepPanel` step-hiding treatment, not a step counter over a fully-open form.
4. Grep for forbidden defaults before shipping: Inter/Roboto font-family values, any purple/indigo/violet gradient background, a centered hero with three identical icon cards, vague superlatives with no product noun.
5. A page that compiles and type-checks is not evidence it looks right — a live render is the only real check for visual flatness.
