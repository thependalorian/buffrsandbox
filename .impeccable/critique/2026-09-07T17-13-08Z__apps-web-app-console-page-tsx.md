---
target: console app (apps/web)
total_score: 23
max_score: 40
na_heuristics: 
p0_count: 1
p1_count: 2
timestamp: 2026-09-07T17-13-08Z
slug: apps-web-app-console-page-tsx
---
Method: dual-agent (A: console-design-review · B: console-detector-browser)

## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 3 | KPI grid and busy states exist, but actions like HITL approve/transition give only a transient note, no loading indicator |
| 2 | Match System / Real World | 4 | Persona-aware nav, correct domain terms (workspaces, HITL, tracks) |
| 3 | User Control and Freedom | 2 | No undo; no confirmation on Destroy workspace despite an existing `Modal` component |
| 4 | Consistency and Standards | 3 | `ui.tsx` primitives reused everywhere, but raw DB table names (`buffr_reglens_runs`, `regulator_directives`) leak into user-facing panel descriptions |
| 5 | Error Prevention | 1 | Destroy workspace fires immediately, same visual weight as reversible actions like Suspend |
| 6 | Recognition Rather Than Recall | 2 | 17 sidebar links across 3 uneven groups, no breadcrumbs |
| 7 | Flexibility and Efficiency | 2 | No shortcuts, no bulk actions, no search/filter on any DataTable |
| 8 | Aesthetic and Minimalist Design | 3 | Home page claims to show "priority paths, not every surface at once," then lists 14 more tiles directly below — contradicts its own copy |
| 9 | Error Recovery | 2 | `ErrorBanner` surfaces raw API/HTTP error strings, no recovery guidance |
| 10 | Help and Documentation | 1 | No inline help or tooltips explaining domain terms (FAST mode, track, HITL statuses) to a first-time regulator |
| **Total** | | **23/40** | **Acceptable (57.5%)** |

## Design Specificity Verdict

**LLM assessment**: Genuinely domain-authored, not template-generic. Real regulator vocabulary throughout: "never auto-licences" HITL approve/refine/reject actions, workspace lifecycle (PROVISIONING→READY→SUSPENDED→DESTROYED), track "regulator-assigned... never derived from an eligibility score." This specificity is a real strength — immediately recognizable as a sandbox/regtech console, not a generic admin template. The flip side: raw Postgres table names doubling as user-facing panel copy is *too* literal a transfer of backend truth into the UI register — precise but not always the right audience-facing word choice.

**Deterministic scan**: CLI detector (exit 2): 1 finding — `layout-transition` warning in a console feature file since removed (`transition: width` — causes layout thrash, use `transform`/`opacity` instead). Browser console injection across `/`, `/apply`, `/observation`, `/workspaces` found a **real, recurring WCAG contrast failure**: `a.nav-link.active` at 3.8:1 (needs 4.5:1) on every route tested, and `button.btn.btn-primary` at 4.4:1 (needs 4.5:1) — the same near-miss blue as the marketing site's primary button, confirming this is a shared token issue, not per-app. Also `line-length` findings on `/observation` (~91-103 characters/line on body text and panel descriptions, above the ~80-char readability guideline).

**Where A and B agree**: A's heuristic-5 finding (Destroy workspace, no confirmation) and B's `layout-transition` finding are both in the same neighborhood of "interaction feels under-hardened" — B's evidence is mechanical, A's is judgment, but they point the same direction. Neither assessment found the fake-modal problem the marketing site has; this app doesn't appear to reuse that component.

## Overall Impression

This is a genuinely domain-specific console, not a reskinned admin template — the information architecture reflects real regulatory workflow (HITL gates, track assignment, workspace lifecycle). The two things holding it back: **one destructive action with zero guardrail** (Destroy workspace), and a **shared color token that fails contrast on both the active-nav-link state and the primary button**, confirmed mechanically on every route tested. The information-density problem (17 nav items, home page showing "priority" and "everything" at once) is the softer but more pervasive issue.

## What's Working

- **Domain-authentic copy as design material**: regulatory constraints and precise state names create genuine trust signals for expert users (regulators, developers) who value precision over marketing polish.
- **Consistent primitive system** (`ui.tsx`): `PageHeader`/`Panel`/`StatusBadge`/`KpiGrid`/`Tabs` reused uniformly across very different pages — `Tabs` correctly implements `role="tablist"`/`aria-selected` for accessibility.
- **Persona-driven nav filtering** (`AppShell.tsx`): a real, if incompletely executed, attempt at reducing irrelevant surface area per role.

## Priority Issues

**[P0] No confirmation on destructive actions.** `workspaces/page.tsx:133-138`: Destroy workspace fires immediately on click, with the same ghost-button styling as the fully reversible Suspend action. Why it matters: an irreversible action visually indistinguishable from a reversible one is a real trust and safety gap for exactly the audience (regulators, bank staff) this console serves. Fix: gate with the existing `Modal` component and danger styling. Suggested command: `/impeccable harden`.

**[P1] Shared primary-color contrast failure, confirmed mechanically.** `button.btn.btn-primary` at 4.4:1 and `a.nav-link.active` at 3.8:1, both against a 4.5:1 requirement, recurring on every route tested. This is the same root cause as the marketing site's contrast finding — a shared design token. Fix: darken the token once in `brand/tokens.css`, fixes both apps. Suggested command: `/impeccable adapt`.

**[P1] Sidebar/home information overload.** 17 unfiltered nav items in one uneven 11-item group; home page shows "priority" tiles then immediately lists 14 more, contradicting its own "not every surface at once" copy. Fix: cap visible groups at ≤4 items with real progressive disclosure. Suggested command: `/impeccable distill`.

**[P2] Errors surface raw API strings with no recovery guidance.** `ErrorBanner message={error}` throughout passes raw HTTP/API text directly to users. Suggested command: `/impeccable harden`.

**[P2] Raw table names leak into user-facing copy.** Panel descriptions literally name Postgres tables (`buffr_reglens_runs`, `regulator_directives`) — precise for a developer, opaque for a regulator persona. Suggested command: `/impeccable clarify`.

**[P3] `layout-transition` performance issue.** `CoverageGrid.tsx:54` animates `width` directly; should animate `transform`/`opacity` instead to avoid layout thrash. Suggested command: `/impeccable optimize`.

## Persona Red Flags

**Alex (Power User)**: Wants to jump straight to reviewing a case. From the home page must scan 17 tiles/3 "priority" cards to find Observation Deck, then click through tabs manually — no deep link to a specific finding (only a `?tab=` param, no `?run=`). The Destroy-without-confirm issue is also an Alex trap: fast, confident clicking will destroy the wrong workspace with no recovery.

**Sam (Accessibility-Dependent)**: `Tabs` correctly implements ARIA roles — genuine strength. But `StatusBadge`/`KpiGrid` trend arrows (↑/↓/→) carry meaning purely by Unicode glyph with no `aria-label` text equivalent — a screen reader announces an ambiguous glyph. No skip-to-content link exists before the 17-item nav, so Sam tabs through the entire sidebar on every single page load. The confirmed 3.8:1/4.4:1 contrast failures directly fail Sam's stated 4.5:1 minimum requirement.

## Minor Observations

- `globals.css` defines only a light palette with no dark-mode variant for the console; worth confirming if that's deliberate for a long-session Operate surface.
- Status badge semantics (READY/SUSPENDED/DESTROYED vs APPROVED/REJECTED vs OPEN/CLOSED) vary per page with no legend, routed through one shared regex-based `StatusBadge` component.
- `/observation` line-length (91-103 chars) exceeds readable measure on panel description text — likely fixable with a `max-width` on the text container.

## Questions to Consider

- With 5 personas × 17 nav items × 3 tabs on Observation Deck alone, has the CRAN/regulator persona path been walked end-to-end, or is persona-filtering purely additive with no per-flow validation?
- Is naming raw database tables in panel copy intentional transparency-as-trust, or should that move to a changelog/docs link instead of user-facing text?
- Should Destroy workspace require typing the workspace name to confirm, given the audience includes regulators auditing real (if synthetic) sandbox state?
