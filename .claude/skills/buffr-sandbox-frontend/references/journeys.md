# User Journeys (detail reference)

Full source: `docs/design-system.md` Section 4. Read this before touching any
page that's part of a multi-step flow (onboarding, wizard, regulator review,
Keep in sync with docs/design-system.md Section 4.

Journeys must be mapped **before** auditing or building any single page in
them — a page can be perfect in isolation and still fail as part of a flow.

**Personas:** host bank (innovation/procurement), fintech/TPP, regulator
(BoN/NAMFISA/CRAN), vendor (marketplace), platform operator (Buffr). Every
console page's primary action must be legible to whichever of these it
serves — a page serving two personas needs to visually separate their
actions, not merge them into one undifferentiated list.

## Design-relevant product-truth constraints (do not violate visually)
- Track assignment (Notification vs. Full Sandbox) is a regulator decision,
  never a platform-computed score — no console UI may present a "recommended
  track" or auto-classification as if the platform has that authority.
  `eligibility_snapshot` is advisory input only; render it labeled as such,
  never as a verdict.
- `workspace-service`'s `endpoint_url` is currently a placeholder string — no
  real IDE/VDI is provisioned yet. The Workspaces UI must show this honestly,
  never a fake embedded IDE chrome implying a working environment exists.
- Exit certificates never imply a licence. Exit-pack UI must visually
  distinguish "sandbox exit" from any licensing-adjacent claim.
- `/institutions` must render each BIAN service domain with an explicit
  fidelity indicator (Live API / Seeded data / Documented-gap), never
  presenting a documented-only capability with the same visual weight as a
  live one. A three-state `StatusBadge` variant is the correct primitive.
- `/ml` has two same-shaped-but-different-source scorecards (human-reviewer
  vs. auto-computed evaluation) sharing field names at the data layer — these
  must render as two visually distinct panels, never merged into one card.

## 4.1 Console: "Onboard a fintech"
```
Apply → Lifecycle (application tracked through stages) → Workspaces (provision)
  → Sandbox testing pages (DLT/ML/Tokenisation/NAMQR/TPP) → Observation/Audit (supervised)
```
**Requirements at each handoff:**
- Apply's success panel must link directly into Lifecycle (no dead-end re-navigation)
- Lifecycle's relationship to Workspaces should be either explicitly linked or explicitly documented as independent — never silently ambiguous
- Every staged-flow page (DLT/ML/Tokenisation/NAMQR) uses true step-hiding, not a decorative progress bar over a fully-open form

## 4.2 Console: Regulator supervision
```
Observation (per-application) → [MISSING: Portfolio overview, fleet-level] → Audit (append-only log)
  → Directive creation → HITL review actions
```
Every automated/AI element (risk flags, scores) needs: explainability (why
flagged — see `docs/design-system.md` Section 4c for the concrete mechanism),
a visible control/stop mechanism, calibrated confidence display, and visible
feedback when a human override happens.

