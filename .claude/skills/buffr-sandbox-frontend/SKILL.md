---
name: buffr-sandbox-frontend
description: Use this skill whenever building, editing, or reviewing any UI/UX in the Buffr Sandbox repo — apps/web (console) or apps/marketing. Applies to new pages, new components, layout changes, token/style edits, and any visual or interaction design decision. Triggers on requests like "build a new page", "add a component", "redesign X", "fix the layout of Y", or "does this look right".
---

# Buffr Sandbox frontend

Canon: `docs/design-system.md`, `brand/tokens.css`, `apps/web/components/ui.tsx`, `docs/marketing.md`.

## Surfaces

- **Console** (`apps/web`): white/near-black neutrals, single blue accent (`--buffr-sandbox-blue`), border-forward panels.
- **Marketing** (`apps/marketing`): same blue accent and type system; long-scroll editorial layout.


## Rules

1. One accent per surface: console/marketing use blue only.
2. Prefer shared primitives in `apps/web/components/ui.tsx`.
3. No emojis in UI copy.
4. Centralize strings in `apps/web/lib/copy.ts` where applicable.
