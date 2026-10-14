---
target: marketing site (apps/marketing)
total_score: 23
max_score: 32
na_heuristics: 7,10
p0_count: 0
p1_count: 3
timestamp: 2026-09-07T17-13-08Z
slug: apps-marketing-app-page-tsx
---
Method: dual-agent (A: marketing-design-review · B: marketing-detector-browser)

## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 3 | No live indicators on the site itself; acceptable for a static marketing surface |
| 2 | Match System / Real World | 4 | Names real institutions/instruments (BoN, NAMFISA, CRAN, ETA 2019 Ch.5) throughout |
| 3 | User Control and Freedom | 2 | `ApplyFocusCard` claims `role="dialog" aria-modal="true"` with no focus trap, no Escape handler, no scroll lock — a fake modal |
| 4 | Consistency and Standards | 3 | `.btn`/`.section-block` reused consistently; `NavMenu` `<details>` dropdowns behave inconsistently with hover-expected desktop patterns |
| 5 | Error Prevention | 2 | No forms on-site besides cookie banner; low stakes, little to prevent |
| 6 | Recognition Rather Than Recall | 3 | Footer duplicates nav |
| 7 | Flexibility and Efficiency | n/a | Not applicable on a Persuade surface |
| 8 | Aesthetic and Minimalist Design | 3 | Clean, but hero has >50% dead space below the fold at desktop width |
| 9 | Error Recovery | 3 | Custom `error.tsx`/`not-found.tsx` exist |
| 10 | Help and Documentation | n/a | Docs live off-site (docs.buffrsandbox.com), out of scope for the marketing surface |
| **Total** | | **23/32** | **Good (72%)** |

## Design Specificity Verdict

**LLM assessment**: Genuinely specific, not generic-SaaS. Copy names real institutions (Bank of Namibia, NAMFISA, CRAN), real legal instruments (Dec 2024 MoU, Electronic Transactions Act Chapter 5), and real product nouns (NAMQR, Namclear, PKCE). The "process vs. platform" split diagram and "three supervisors, one platform" schematic are argument-shaped information design, not decoration. This reads as authored for this specific regulatory context.

**Deterministic scan**: CLI detector (exit 2, static/CSS scan): 1 finding — `codex-grid-background` (decorative grid-line background gradient, `globals.css:503`, advisory/slop category). Browser console injection across `/`, `/how-it-works`, `/sandbox`, `/apply` found a consistent pattern: `low-contrast` on `.btn-primary` (white on `#1e6fff`, 4.4:1 vs 4.5:1 required — fails by a hair) on every page, and a `text-occlusion` finding repeating verbatim across sub-pages (nav links "Eligibility and tracks"/"For fintechs"/"Open banking" reported as visually covered by `h1.page-title`, same percentages every time). The identical repetition across unrelated pages strongly suggests a shared nav/header measurement artifact rather than a real per-page defect — flagging as **likely false positive**, not confirmed by screenshot. `/sandbox` alone returned 32-33 findings, dominated by `low-contrast` on `span.stack-chip` (#1e6fff on #e8f0ff, 3.8:1) repeated ~24-25 times — this is one systemic color-pairing issue counted once per instance, not 24 separate defects. Detector output was non-deterministic run-to-run on `/sandbox` (32 vs 33 findings) — treat exact counts as approximate.

**Where A and B agree**: Both flag `/sandbox` as overloaded — A calls it an "unfiltered feature dump" (10 anchor sections), B's repeated `low-contrast` chip finding is largely driven by the same page's dense stack-chip grid. The contrast failures B found (4.4:1 on primary buttons, 3.8:1 on chips) are a concrete, fixable version of what A flagged more impressionistically as "aesthetic, minor visual noise."

## Overall Impression

The site is unusually well-argued for a B2B/B2G marketing site — it reads like it was written by someone who understands the regulatory mechanics, not a generic template filled with institutional nouns. The biggest opportunity is editorial: the `/sandbox` page tries to be the whole product catalog in one scroll, diluting the actual pitch, and two real (if narrow) accessibility contrast failures are shipping on every page's primary CTA.

## What's Working

- **`ProcessPlatformSplit`/`SupervisorPlatformMap`** turn an abstract regulatory-overlap argument into information design in two seconds — genuinely persuasive, not filler.
- **Copy discipline**: no marketing fluff; every sentence names a mechanism (OAuth2+PKCE, Testing Agreement caps, exit packs). Builds credibility with a skeptical institutional reader.
- **Token system** (`brand/tokens.css`) used consistently across chrome, cards, and schematics — makes the site feel like one product.

## Priority Issues

**[P1] Primary-button contrast fails WCAG AA by a hair.** White text on `#1e6fff` measures 4.4:1 against a 4.5:1 requirement, confirmed by the detector on every page (`/`, `/apply`, `/sandbox`). Why it matters: fails an objective, testable accessibility standard on the site's single most important interactive element (every primary CTA). Fix: darken `--buffr-sandbox-blue` slightly or use a heavier font-weight/larger size exception permitted under WCAG's large-text threshold. Suggested command: `/impeccable adapt` or `/impeccable audit`.

**[P1] Fake modal in the Apply flow.** `ApplyFocusCard.tsx` renders `role="dialog" aria-modal="true"` with no focus trap, no Escape-to-close, no scroll lock — screen-reader users are told it's a modal; sighted users can scroll past it. Why it matters: this is a real WCAG violation (ARIA role promises behavior the component doesn't deliver) at exactly the moment (application entry) where trust matters most. Fix: either implement real modal semantics or drop the ARIA modal role for an inline card. Suggested command: `/impeccable harden`.

**[P1] `/sandbox` is an unfiltered feature dump.** 10 anchor sections (workspaces, data, marketplace, Deck, RegLens, open banking, NAMQR, DLT/ML/tokenisation, USF/ATM) crammed onto one page, with an 8-item on-page jump nav exceeding working-memory span. This is also what's driving the bulk of B's `low-contrast` chip findings. Why it matters: dilutes the pitch a first-time evaluator (bank/fintech/regulator) actually came for. Fix: tier by audience — 3 sections as the pitch, the rest behind a "full capability list" link. Suggested command: `/impeccable distill`.

**[P2] Hero dead space.** Screenshot-confirmed >50% of the 100vh hero is empty below the CTA row at desktop widths; content is top-weighted with no visual anchor filling the lower half. Suggested command: `/impeccable layout`.

**[P2] Nav overload before first scroll.** 6 top-level items + 2 dropdowns (9 destinations) compete with the hero CTA for attention on first paint. Suggested command: `/impeccable clarify`.

## Persona Red Flags

**Jordan (First-Timer)**: Lands on home, clicks "Open the sandbox" and jumps to a *different subdomain* (`app.buffrsandbox.com`) with no warning — a jarring, unexplained domain change for someone unsure this is a trusted destination. Landing directly on `/apply` also triggers the pre-expanded `ApplyFocusCard` before Jordan has decided to apply — an unrequested interruption at the highest-trust moment.

**Casey (Distracted Mobile)**: Per CSS, `.hero-visual` (the console screenshot — the only concrete product evidence on the page) is `display:none` under 860px, leaving mobile users with text-only hero. The fixed-position cookie banner will stack against the CTA row on small viewports.

## Minor Observations

- Footer duplicates nearly every header link — worth checking if it's read or just visual noise at that length.
- `ApiStackSchematic` is marked `@deprecated` in source yet still actively used twice on `/sandbox` — dead-code smell.
- The decorative grid-line background (`globals.css:503`, flagged by the detector) is advisory-only; low priority but easy to reconsider while touching that file.

## Questions to Consider

- If regulators are the highest-trust-bar audience, why does the homepage lead with "Open the sandbox" (a fintech-coded CTA) rather than a regulator-specific entry path?
- Does the 10-section `/sandbox` page exist because the IA genuinely needs one page, or because no one decided which 3 sections are the pitch and which 7 are reference?
- Should Buffr RegLens have equal visual weight to core sandbox workspaces on the homepage, given it's described elsewhere as a first-party *extension*, not the flagship product?
