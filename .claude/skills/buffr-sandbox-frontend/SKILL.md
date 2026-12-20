---
name: buffr-sandbox-frontend
description: Use this skill whenever building, editing, or reviewing any UI/UX in the Buffr Sandbox repo — apps/web (console) and apps/marketing. Applies to new pages, new components, layout changes, token/style edits, and any visual or interaction design decision. Triggers on requests like "build a new page", "add a component", "redesign X", "fix the layout of Y", or "does this look right".
---

# Buffr Sandbox frontend

Canon: `docs/DESIGN_SYSTEM.md`, `brand/tokens.css`, `apps/web/components/ui.tsx`, `docs/APP_FLOW.md` (Governed Workbench).

## Surfaces

- **Console** (`apps/web`): Governed Workbench — surface `#F7F6F2`, ink `#171D35`, accent `#0029D6`, soft radii, flat KPIs, synthetic-data chrome.
- **Marketing** (`apps/marketing`, `:3101`): same Governed Workbench tokens; copy in `lib/copy/`; product shots in `public/marketing/`; Apply keeps a video placeholder.

## Rules

1. One accent per surface: console/marketing use `--buffr-sandbox-blue` only.
2. Prefer shared primitives in `apps/web/components/ui.tsx`. One system — no parallel `.sb-*` library.
3. No emojis in UI copy.
4. Centralize strings in `apps/web/lib/copy.ts` where applicable.
5. Product boundaries are release blockers: synthetic only, evidence is not a licence, RegLens needs named human approval, rails are simulations, accepted ≠ settled.
6. Workspace fidelity: IDE and VDI are views of the same code-server workspace; Console is its integrated terminal; fixed ML pipeline must not be presented as full Jupyter. App panes load a one-time ticket URL (`lib/workspace-apps.ts`), never a stored endpoint URL.
7. Inventory callers before removing layouts; migrate then delete — never delete domain/auth/lifecycle behaviour with old chrome.
