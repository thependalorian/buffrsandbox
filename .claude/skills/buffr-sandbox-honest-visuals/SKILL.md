---
name: buffr-sandbox-honest-visuals
description: Use when writing or reviewing marketing pages, product screens, screenshots, diagrams, demo video or UI copy in Buffr Sandbox. Enforces "real, not fakes": visual clarity backed by true, checkable substance. Triggers on hero or section design, screenshots, mockups, stats, copy review, claims about workspaces, rails, RegLens or evidence.
---

# Buffr Sandbox: honest visuals and copy

Companion to `buffr-sandbox-frontend` (tokens, components). That skill says how it looks; this one says what may be shown or claimed. Source of truth for claims: `docs/PRD.md`, `docs/DESIGN_SYSTEM.md`, `docs/APP_FLOW.md section 9`. Where this skill and the repo disagree, the repo wins and this file gets fixed.

## Principle

Marketing communicates visually, not by merely containing less text. Visuals never replace saying what the product does, who it serves and what happens next. The product itself is task-led: clear, safe, efficient, sometimes dense. Marketing is editorial and decision-led.

## Hierarchy

- Marketing order: audience, problem, offer, proof, next step.
- Supervisor review order: application identity, status, required review, evidence, decision controls.
- Developer order: workspace status, open environment, tools, test results, troubleshooting.
- Prominence is earned. A big card holding a placeholder or unverified number misleads. KPI cards are optional; a role with no real KPI gets none.

## Section richness without fakery

No section is only a heading plus text. Use a different medium per idea: real screen, accurate diagram, short real demo, detailed copy, linkable evidence. Do not repeat hero, three cards, three cards, CTA. If no approved photo exists, use typography or an honest diagram, never a fake office.

## Hard rules

1. Screenshots come from the real app, synthetic data, no credentials or private URLs. Record capture date, build, page, reviewer. Caption simulation context. A screenshot proves what was visible then, not that a workflow works for everyone.
2. Concept boards and AI comps (Sandbox PNGs) are labelled illustrative where shown as product. Never call them screenshots, never write "the screens teams use every day".
3. Diagrams are accurate: no line to a live regulator or bank that does not exist, no flowing-data animation implying live integration. Show accepted, cleared and settled as distinct.
4. Numbers: sourced from the repo or an authorised service, with date and unit. Synthetic values labelled. Missing is not zero. Never invent counts, benchmarks, customers or performance.
5. People and logos: consent and licence on file, else do not use. No regulator or partner logos as credibility. Never imply supervisor adoption, a pilot or endorsement (no supervisor has signed the steering charter; first pilot not started).
6. Video: a real recording of a real journey with captions and transcript, or an honest labelled poster. Never a play button that plays nothing, never a fake terminal or editor image that looks interactive.
7. Motion explains change only. No counters running to invented totals, no animated "live" signals on simulated services, reduced-motion alternative for every animation.

## Claims to avoid (and what to say)

| Avoid | Say |
|---|---|
| Build and prove products | Test and collect evidence for human review |
| Rails that behave like the real thing | Rails simulate selected flows and states; not connected to live national infrastructure |
| Fully isolated environment | Describe the actual workspace controls and limits |
| Every finding is approved | Findings can be rejected or sent back; named human approval is required before publication |
| Supervisors see work as it happens | Authorised views within a supervisor's scope |
| Free to experiment | Omit unless pricing is decided |
| Evidence proves / approves | An evidence pack is not a licence, approval to operate or finding of compliance |
| A score assigns a track | Advisory only; the supervisor decides the track |

Always keep: synthetic data only; simulated rails; supervisors decide; RegLens needs named human approval; no emojis.

## Workspace truth (verify before writing)

Check `docs/DESIGN_SYSTEM.md` section on the four modes. As of 2026-12-06 it records: VDI and Code share one code-server; Code embeds the ttyd terminal through `workspace-ingress-service` when `terminal_endpoint_url` is set; each workspace sits on its own internal network and READY follows the editor healthcheck; Notebook is JupyterLab when provisioned, else the fixed credit-risk-basic ml-sandbox stand-in (not arbitrary code); Playground calls sandbox APIs. Compute may be unavailable: copy must say so. If the code changes, copy and this line change with it.

## Copy mechanics

- Copy lives in `apps/web/lib/copy.ts` and `apps/marketing/lib/copy/`. Edit the canonical object in place. Never ship a spread-override layer over the original.
- Must pass `copy:check` and `guard:copy`: no can, may, just, that, could, actually, should, would, might; no semicolons or em dashes; no hedging; no three same-length sentences in a row.
- Before changing a string that states a policy (access expiry, audit retention, notification track, telemetry scope, liquidity scope) read the server config or PRD first. Do not rewrite a string from a review that did not read the code.
- Re-run tsc, tests and the browser journey that uses each changed key.

## Images: comps are not screenshots

The Sandbox PNGs in `apps/marketing/public/marketing` are design comps. Caption them "Design comp. Synthetic example; not a live national system." Never call them screenshots or "the screens teams use". A slot that needs a real capture shows a labelled empty frame ("Real capture to be added") and is listed as an owner action. No founder photo, no AI people, no placeholder video frame.

## Third-party and confidential material

- A press article or report by someone else is reproduced in full only on the owner's explicit instruction, with author, publisher, date, link and a note that it states the author's view. Record the missing republication permission as a gap row and keep a guard that the text stays verbatim (`npm run about:check`). Keep quoted text in `apps/marketing/content/`, outside `lib/copy` (the writing rules do not apply to a quotation).
- A document marked confidential or restricted (a vendor audit report, a client deck) is summarised at the level of its opinion and scope, never reproduced. Say so in the text. Client names, employer names and colleague names stay out of published docs unless the owner says otherwise; use a redaction note.
- Docs that will be published stand alone: name a source by title, author and date, not by repo path, `.md` file or gap id.

## Research attribution

Check who did which research before writing it down. Internship work, the owner's independent research and vendor material are different sources with different trust. Never write "not opened" about a file without opening it: search the owner's Downloads and sandbox-research folders first, read in chunks of 500 lines or fewer and state the ranges read. Do not describe the platform's gaps in public-facing research text; state what it provides.

## Guards that must pass before a marketing deploy

`npm run copy:check`, `npm run richness:check` (no bare section), `npm run about:check` (after the build, with the same dist directory), `tsc`, `npm run deadcode`, `npm run guard:a11y`, plus a browser pass at 320, 375, 768, 1024 and 1440 px (overflow, console and CSP errors, fonts loaded, one h1, text under 12px, tap targets, contrast on rendered pixels). A new guard needs a scratch-copy mutation proof (it once passed only because the text also sat in the page's script data).

## Deploying the marketing site (only on the owner's instruction, own command)

1. Build from the minimal deploy folder linked to the Vercel project `marketing` (copy `app`, `components`, `lib`, `content`, `public`, `scripts`, config files and `brand/`), with `NEXT_PUBLIC_CONTACT_EMAIL` passed by `--build-env`. Never leave a `.env.local` token in it.
2. `vercel deploy` a preview first and check it with `vercel curl` (previews sit behind login). Check every route, redirects, assets and headers.
3. `vercel deploy --prod` in its own command, then check the live URL: routes 200, redirects 308, security headers, contact link, changed strings present, banned names absent.
4. Never deploy a tree another agent is still editing.

## Product surfaces checklist

- Shell: navigation filtered by real role, clear location, synthetic banner that does not eat workspace area.
- Observation Deck: only scope the user may see; advisory finding versus human decision visible; loading, empty, error, no-access states distinct; no invented telemetry.
- Workspace: honest state (provisioning, ready, unavailable), real route in, no image pretending to be an editor.
- Forms: requirements first, plain labels, real validation, confirmation only when the system confirms; label matches the true action (draft versus submit).
- Tables and charts: units, timestamps, source; status in text not colour alone; sort and filter only if they work.
- Accessibility: contrast, keyboard, visible focus, zoom, reduced motion, captions. Static guards are not a WCAG assessment; do not claim compliance.

## Before publishing a marketing page

Run the section-richness check, word counts, screenshots at 390, 768 and 1440, contrast on rendered pixels, one h1, no text under 12 px, no console errors. Keep an asset register (source, approval, date) and a claim register (claim, evidence) in `docs/APP_FLOW.md section 9a`.
