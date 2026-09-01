# Buffr HQ Product Site — Goals, Instructions & Full Layout Brief

Scope: **`apps/web/app/hackathons/`** — this is the real product, not the marketing teaser. Its job is to take a visitor from "browsing events" to "standing inside the venue" with as few clicks and as little friction as possible. Everything below is light-theme, uses only real assets already in your repo, and respects the marketing/product app boundary already established.

---

## 1. Goals

1. **Get someone from landing to inside the venue in under 60 seconds.** Every layout decision below is judged against this — no unnecessary steps, no dead-end pages.
2. **Make the venue the hero, not an afterthought.** Most hackathon platforms bury the "cool part" behind three forms. Here, a live/preview glimpse of the venue should be visible from the very first screen.
3. **Never blend Sandbox and HQ visually or navigationally.** A user should always know which product they're in. Cross-links are explicit ("Switch to Sandbox"), never implicit.
4. **Every image on this site is a real screenshot or a real in-venue sprite composite — nothing invented, nothing placeholder-gray.** If an asset doesn't exist yet, that's a flagged gap, not a stock image.
5. **Host-agnostic tone throughout.** Copy never assumes "the" event — always "an event" or "your event," since any bank/fintech can be the host.
6. **Gamification is felt before it's explained.** Leaderboards, badges, and XP should be visually present on the events index and event page, not just inside the venue after judging starts.

---

## 2. Instructions (binding rules for anyone building this)

- Import tokens from `brand/tokens.css` only. Never redefine `--hq-*` locally in a component.
- Every route under `app/hackathons/` is wrapped by `app/hackathons/layout.tsx` → `HqNav` + `AccessibilityProvider`. Don't re-implement nav per-page.
- Product screenshots live in `apps/marketing/public/screenshots/` — **do not duplicate them into `apps/web/public/`**. If this app needs to reference its own UI in a "what you'll see" preview, generate it live from real venue map data via `VenueMapPreview.tsx`, not a static screenshot (screenshots are marketing's job, live previews are the product's job).
- Sprite assets (`avatar.png`, `floor-tile.png`, `wall.png`, `kiosk.png`, `mentor-desk.png`, `sponsor-booth.png`, `reglens-booth.png`, `whiteboard.png`, `gallery-wall.png`, `stage.png`, `leaderboard.png`, `portal.png`, `deco-*`) are the only venue art. Any new interactive object must ship a sprite in `hackathon-venue-sprites/` before it ships in code — no missing-texture states.
- All data comes through existing hooks: `useEvents`, `useEvent`, `useEventExtras`, `useTeam`, `useTeamGamification`, `useSubmissions`, `useJudging`, `useOrganizerMetrics`, `useVenue`. New components consume these — don't inline `fetch()` calls in page components.
- Route params follow Next.js App Router convention: `[slug]` for event, `[teamId]` nested under it.
- Every page must degrade sensibly with zero data (no events yet, no team yet, no submission yet) — empty states are part of the spec, not an afterthought.

---

## 3. Route → Layout map

```
/hackathons                      → Events Index (browse/discover)
/hackathons/create               → Host Wizard
/hackathons/[slug]               → Event Overview (the "front door" of one event)
/hackathons/[slug]/register      → Registration + Team Formation
/hackathons/[slug]/team/[teamId] → Team Dashboard
/hackathons/[slug]/team/[teamId]/submission → Submission workspace
/hackathons/[slug]/venue         → THE VIRTUAL SPACE (Excalibur canvas)
/hackathons/[slug]/venue/brandberg → Judges-only room (gated)
/hackathons/[slug]/judge         → Judge dashboard
/hackathons/[slug]/leaderboard   → Public leaderboard (also viewable from stage object in-venue)
/hackathons/[slug]/gallery       → Opt-in public submission gallery
/hackathons/[slug]/organizer     → Organizer console
/hackathons/[slug]/spectate      → Read-only camera view
/hackathons/[slug]/survey        → Post-event survey
```

---

## 4. Page-by-page: sections, components, image placement

### 4.1 `/hackathons` — Events Index

**Goal:** discovery and momentum — show that things are actually happening.

| Section | Component | Content | Image/asset |
|---|---|---|---|
| Hero | `Home/Hero.tsx` (new) | Headline + dual CTA (Browse / Host) | Live composited venue preview — generated via `VenueMapPreview.tsx` rendering `lobby.json` + `floor-tile.png`/`deco-*`, NOT a static image |
| Live now | `Home/LiveEventsStrip.tsx` (new) | Grid of `ACTIVE`/`OPEN` events from `useEvents()` | Per-event: host logo (from `host_bank_organizations` data) — no generic placeholder; if host has no logo, render initials badge instead |
| How it works | `Home/HowItWorks.tsx` (new) | 4-step strip: register → team up → build → judged live | No images — icon-only, keeps it fast |
| Venue showcase | `Home/VenueShowcase.tsx` (new) | "A venue, not a video call" | Composite render of `etosha-pan.json` (common area — most visually interesting zone) via the same live-preview approach |
| Gamification showcase | `Home/GamificationShowcase.tsx` (new) | Leaderboard/badge preview using **real** `useTeamGamification` sample or clearly marked "example" data if no event has scores yet | `CoverageGrid.tsx` and `LeaderboardTable.tsx` components rendered live, not screenshotted |
| Stats band | `Home/StatsBand.tsx` (new) | Cumulative counts across all hosted events (real query, zero-state safe) | None |
| Final CTA | `Home/FinalCta.tsx` (new) | Dual path | None |

**New folder needed:** `features/hackathon/components/Home/` (doesn't exist yet).

---

### 4.2 `/hackathons/create` — Host Wizard

**Goal:** a host bank/fintech can fully configure an event without touching JSON.

Uses the 5-step wizard from earlier (`HostWizard/StepBasics.tsx`, `StepSchedule.tsx`, `StepJudging.tsx`, `StepPrizes.tsx`, `StepReview.tsx`) — light-themed, no image content (this is a form-heavy utility page, imagery would slow it down). One exception: `StepReview.tsx` should render a **live** `VenueMapPreview.tsx` of the default venue layout so the host sees what participants will experience before publishing.

**New folder needed:** `features/hackathon/components/HostWizard/`.

---

### 4.3 `/hackathons/[slug]` — Event Overview

**Goal:** convert a visitor into a registrant. This is `EventLanding/` — mostly exists already, needs section reordering + image placement corrected.

| Section | Component (existing) | Correction needed |
|---|---|---|
| Hero | `EventLanding/Hero.tsx` | Add countdown (`CountdownTimer.tsx`) + host badge; background should be a subtle tiled `floor-tile.png` pattern at low opacity, not a stock image |
| Schedule | `EventLanding/Schedule.tsx` | No change — data-driven from `useEventExtras` |
| Prizes | `EventLanding/Prizes.tsx` | No change |
| Sponsors | `EventLanding/Sponsors.tsx` | Sponsor booth preview — link each sponsor card visually to its in-venue `sponsor-booth.png` icon so users understand "you'll find them in the venue" |
| **New: Venue preview strip** | `EventLanding/VenuePreviewStrip.tsx` (new) | Thumbnail row of each zone (lobby, etosha-pan, dune-45, welwitschia, trans-kalahari) rendered via `VenueMapPreview.tsx`, each clickable → deep-links into `/venue?room=X` |
| CTA | `EventLanding/RegisterButton.tsx` | If already registered, button becomes "Enter venue" instead — check via `useTeam`/participant state |

**New component needed:** `VenuePreviewStrip.tsx` — this is the single highest-leverage addition, since it's what makes the venue feel real before someone even registers.

---

### 4.4 `/hackathons/[slug]/register` — Registration + Team Formation

**Goal:** minimize steps between "I'm interested" and "I have a team."

| Section | Component (existing) |
|---|---|
| Participant form | `Registration/ParticipantForm.tsx` |
| Team selection (create/browse/join) | `Registration/TeamSelection.tsx` |
| **New: Avatar picker** | `Onboarding/AvatarCustomizer.tsx` (new) — inserted as the last step before entering venue for the first time |

No stock imagery — this is a form flow. The avatar customizer is the only visual step, using frames from `avatar.png`.

**New folder needed:** `features/hackathon/components/Onboarding/`.

---

### 4.5 `/hackathons/[slug]/team/[teamId]` — Team Dashboard

Existing `TeamDashboard/` components (`TeamInfo.tsx`, `MemberList.tsx`, `JoinRequests.tsx`, `SubmissionPreview.tsx`) — light-themed, no new imagery. Add:

- **`RoomDecoratePanel.tsx`** (new) — lets the team preview/set their claimed room's banner color, shown with a live render of their assigned `team-room-*.json` map.

---

### 4.6 `/hackathons/[slug]/team/[teamId]/submission` — Submission Workspace

Existing `TeamDashboard/SubmissionPreview.tsx` extended with:
- `VisibilityToggle.tsx` (new — opt-in gallery sharing)
- Fault coverage badge preview (`CoverageGrid.tsx`, already exists) — pulls from `useTeamGamification`, correctly wired to whatever `0063_hackathon_fault_coverage.sql` actually stores.

---

### 4.7 `/hackathons/[slug]/venue` — THE VIRTUAL SPACE

**This is the product's centerpiece — the single most important page on the entire site.**

| Layer | Component (existing/new) | Asset |
|---|---|---|
| Canvas renderer | `Venue/VenueRenderer.tsx` (migrate to Excalibur per earlier plan) | `hackathon-venue-maps/*.json` + all `hackathon-venue-sprites/*.png` |
| Avatars | `Venue/Avatar.tsx` | `avatar.png` |
| Interactive objects | `Venue/InteractiveObject.tsx` | `kiosk.png`, `mentor-desk.png`, `sponsor-booth.png`, `reglens-booth.png`, `whiteboard.png`, `gallery-wall.png`, `stage.png`, `leaderboard.png`, `portal.png` |
| Decoration layer | new — `Venue/DecorationLayer.tsx` | `deco-bush-simple.png`, `deco-cactus-1/2.png`, `deco-rock-1/2/3.png`, `deco-road-tile.png` |
| Chat | `Venue/ChatOverlay.tsx` (wire to `0066_hackathon_chat.sql`) | — |
| Media/proximity video | `Venue/MediaPanel.tsx` | — |
| Mentor queue | `Venue/QueueModal.tsx` (wire to `0064_mentor_queue.sql`) | — |
| Leaderboard overlay | `Venue/LeaderboardOverlay.tsx` | — |
| **New: minimap** | `Venue/Minimap.tsx` | Derived from map JSON bounds, no separate art |
| **New: virtual D-pad (mobile)** | `Venue/VirtualDPad.tsx` | — |
| **New: shortcuts panel** | `Venue/ShortcutsPanel.tsx` | — |
| **New: status indicator** | `shared/StatusIndicator.tsx` | — |
| **New: XP bar** | `shared/XpBar.tsx` | — |

**Product placement note:** the `reglens-booth.png` sprite existing tells me RegLens (a real Buffr product per `apps/buffr-reglens-service`) is meant to have a physical presence in the venue — likely a booth that lets participants learn about/try RegLens mid-hackathon. This is a legitimate cross-product placement (RegLens is a Buffr product, this isn't scope creep) — wire `InteractiveObject.tsx`'s `reglens_booth` type to link out to whatever RegLens's actual info surface is (check `apps/buffr-reglens-service/README.md` for what to link to).

---

### 4.8 `/hackathons/[slug]/venue/brandberg` — Judges' Room

Same renderer, gated map (`brandberg.json`), no new components — access enforced server-side via venue token role check.

---

### 4.9 `/hackathons/[slug]/judge` — Judge Dashboard

Existing `Judging/JudgeDashboard.tsx`, `Scorecard.tsx`, `ConflictOfInterestGuard.tsx` — no new imagery, form/data-dense page by design.

---

### 4.10 `/hackathons/[slug]/leaderboard` — Public Leaderboard

New standalone page wrapping `shared/LeaderboardTable.tsx` — full-width, this is the page people screenshot and share, so it should look intentional: light theme card, host logo top-left, live rank-change animation.

---

### 4.11 `/hackathons/[slug]/gallery` — Public Gallery

New page (spec'd earlier) — grid of opt-in submissions, each card showing `screenshots[0]` if provided by the team (real user-uploaded images, not stock).

---

### 4.12 `/hackathons/[slug]/organizer` — Organizer Console

Existing `Organizer/OrganizerConsole.tsx`, `AnnouncementBroadcaster.tsx`, `ModerationPanel.tsx` — wire to `useOrganizerMetrics.ts` (already exists). Add a room-occupancy heatmap using real zone names from the map files (lobby, etosha-pan, dune-45, welwitschia, brandberg, trans-kalahari, team-rooms).

---

### 4.13 `/hackathons/[slug]/spectate` and `/hackathons/[slug]/survey`

Spectate: read-only camera mode from earlier spec, reuses `VenueRenderer.tsx` in `mode="spectator"`.
Survey: simple form wired to `0016_hackathon_collaboration.sql`'s survey tables — no imagery.

---

## 5. Component inventory — what to build vs. what exists

**Exists, needs light-theme pass only:**
`EventLanding/*`, `Judging/*`, `Organizer/*`, `Registration/*`, `TeamDashboard/*`, `Venue/Avatar.tsx`, `Venue/ChatOverlay.tsx`, `Venue/InteractiveObject.tsx`, `Venue/LeaderboardOverlay.tsx`, `Venue/MediaPanel.tsx`, `Venue/QueueModal.tsx`, `Venue/VenueMapPreview.tsx`, `Venue/VenueRenderer.tsx`, `shared/Badge.tsx`, `shared/CountdownTimer.tsx`, `shared/CoverageGrid.tsx`, `shared/LeaderboardTable.tsx`

**Net new, needed for this brief:**
`Home/` (entire folder), `HostWizard/` (entire folder), `Onboarding/` (entire folder), `EventLanding/VenuePreviewStrip.tsx`, `TeamDashboard/RoomDecoratePanel.tsx`, `TeamDashboard/VisibilityToggle.tsx`, `Venue/DecorationLayer.tsx`, `Venue/Minimap.tsx`, `Venue/VirtualDPad.tsx`, `Venue/ShortcutsPanel.tsx`, `shared/StatusIndicator.tsx`, `shared/XpBar.tsx`, `shared/HqNav.tsx`

---

## 6. Before writing more code — one required check

Since `0056`–`0066` migrations exist for gamification, venue tokens, fault coverage, mentor queue, and chat, **every "New" component above that touches gamification, chat, or mentor-queue data must be wired against the actual column/table names in those migrations**, not the schema I proposed in earlier turns. Paste `0056_gamification_engine.sql`, `0063_hackathon_fault_coverage.sql`, `0064_mentor_queue.sql`, and `0066_hackathon_chat.sql` and I'll reconcile the hook contracts (`useTeamGamification.ts`, `useVenue.ts`) against what's actually there before we write `CoverageGrid`, `XpBar`, `QueueModal`, or `ChatOverlay` wiring code.


# Buffr Hackathon — Best Ever Execution Blueprint

*Version 1.2 — corrected 2026-09-01 (twice): an earlier draft of this header
presented one illustrative sample event's parameters (theme, dates, capacity,
regulator observation) as if they were fixed platform policy. They are not. A
hackathon on **Buffr HQ** — Buffr's own hackathon platform, a separate product
from Buffr Sandbox, not a Sandbox feature or something that runs "on" Buffr
Sandbox infrastructure — is host-agnostic: any host bank, fintech, vendor, or
independent organiser can run one, and the hosting organisation sets the theme,
dates, capacity, judging criteria, and prizes. Regulator observation is NOT implied
by running a hackathon at all — `hackathon_events` has no relationship to
`sandbox_applications`/`application_regulators` in the schema, so nothing about a
hackathon is visible on the Observation Deck. The one intentional, narrow bridge
between the two separate products — `hackathon_submission_outcomes
.grants_sandbox_access` — is explained in full under "Platform canon" below; it
is never an automatic grant and never evidence that Buffr HQ runs on Sandbox
infrastructure. The example event below (26–27 September 2026, "Open" theme, 50
teams) is one illustrative sample, not a spec for every event.*

*Kernel scope:* event creation, registration/team formation, submission pipeline,
multi-round judging, spatial venue, gamification — all reusable by any host for any
theme.

---

## 📑 TABLE OF CONTENTS

1. **Event Creation — Full API Contract & Lifecycle**
2. **Registration & Team Formation — Deep UI/API Spec**
3. **Submission Pipeline — Draft, Validate, Submit, Resubmit**
4. **Judging Workflow — Multi-panel, Conflict-of-Interest, Anonymous Scoring**
5. **Spatial Venue — Complete Tiled-Compatible Map Configuration**
6. **Interactive Objects — Behaviour Specifications for Every Zone**
7. **Gamification Engine — Tables, Triggers, Badge Logic, Coverage Grid**
8. **Authentication & Authorisation — Scoped Tokens, Roles, Permissions Matrix**
9. **Frontend Component Library — Exact React Components & State Machines**
10. **Backend Service Orchestration — Sequence Diagrams & Error Handling**
11. **Infrastructure & Scaling — Stateful Compute, Media SFU, CDN**
12. **Launch, Monitoring, & Post-Event Analytics**

---

## Platform canon (self-contained)

Buffr HQ is its own hackathon platform — not a Buffr Sandbox feature. It has no
built-in relationship to BoN / NAMFISA / CRAN or to sandbox tracks; a hackathon
event is invisible to regulators and the Observation Deck by default. The one
exception is the narrow, opt-in bridge already named above
(`grants_sandbox_access`): if a host explicitly flags a winning team as eligible
for the separate Buffr Sandbox regulatory programme, that team's *own subsequent
sandbox application* (a distinct, separately-created record) can surface to
regulators the normal way any sandbox application does — same
`application_regulators` model (default BoN+NAMFISA; CRAN via `0021` +
postal/USSD/ICT/MoU sludge: BoN↔CRAN 6 Dec 2024, NAMFISA↔CRAN 27 Nov 2023). Exit /
awards never imply a licence.

**Unbundle / decouple:** Hackathons are four services by standing rule (events / teams /
submissions / judging). Do not re-merge them. Same rule applies platform-wide (open
banking consent / AIS / PIS / CoF / CoP; NPS FMI Namclear / NISS / IPS / SADC). Canon: `docs/service-boundaries.md`.

**Status: shipped (2026-08-27); judging pipeline verified pre-split, collaboration
layer and the 4-way split not yet curl-verified.** What was originally one service
(`hackathon-service`) is now four — `hackathon-event-service` (3011),
`hackathon-team-service` (3018), `hackathon-submission-service` (3019),
`hackathon-judging-service` (3020) — per an explicit user decision to execute a
decoupling/unbundling proposal that engineering review had initially recommended
against; see `docs/service-boundaries.md` for the full record of that decision, what it
cost (a distributed conflict-of-interest check and leaderboard instead of one SQL
join), and what it didn't change (the schema and business rules below are unchanged by
the split — only which process runs which table). Schema: `0008_hackathon.sql`
(events/teams/submissions/scorecards), `0012_host_bank_organizations.sql` (5 real
`HOST_BANK` organizations: FNB, Standard Bank, Bank Windhoek, Nedbank, NamPost),
`0013_hackathon_judging_extension.sql` (multi-round judging, host-appointed judges,
per-event criteria, submission outcomes), `0014_hackathon_team_members.sql` (team
membership), and `0016_hackathon_collaboration.sql` (team join-requests, mentors,
submission comments, event announcements, surveys). The judging pipeline was
curl-verified end to end *before* the split (single process): an FNB-owned event,
judging criteria, `DRAFT → OPEN` transition, team + member registration, judge
assignment, submission upsert, automated screening, the conflict-of-interest guard,
the leaderboard, an outcome record, and the feedback endpoint all passed. The
post-split 4-service version and the `0016` collaboration endpoints are typechecked but
not yet curl-verified — Docker was paused mid-session for a host-resource issue (see
`docs/service-boundaries.md`).

**Frontend/venue status (2026-09-01):** the `apps/web/features/hackathon/` module —
event landing, registration, team dashboard, judging UI, the spatial venue renderer,
and gamification components — is real, built code, not a future plan; see the
correction at the top of §9. It compiles clean (`npx tsc --noEmit` in `apps/web`)
and the dev server renders `/hackathons` without errors, but has not been
curl/click-verified against live backend data end-to-end in a browser — the local
gateway (expected on port 3000) was blocked for part of this work by an unrelated
process squatting that port on the dev machine, an environment issue, not a code
one. `venue-websocket-service`'s `handleMove` and spawn logic are now
server-validated rather than client-trusted — see the correction in §5.3. The venue's sprite art is now generated **in-house, procedurally, with no external
API dependency** — `scripts/assets/generate-hackathon-sprites-inhouse.py` (Python +
Pillow, already available locally) draws every asset from primitive shapes at a
small base resolution and upscales with nearest-neighbor for a real blocky
pixel-art look, then writes the PNGs directly to
`apps/web/public/hackathon-venue-sprites/`. This supersedes
`scripts/assets/generate-hackathon-sprites.mjs` (the original SpriteCook-API-based
generator, left in the repo but no longer the primary path) — that script's
`floor-tile`/`wall` prompts both said "dark modern office" with no relation to the
documented Namibia sand/rock palette, and its `portal` prompt asked for a "blue
energy swirl" disconnected from the rest of the void/amber design system. The
in-house generator's palette is instead kept in sync by hand with the real
`--hq-*` tokens in `apps/web/app/globals.css`, and has already been run once
(2026-09-01) to produce the current sprite set. The canvas fallback colors and
on-canvas zone-name labels were also fixed to match.

**Corrected 2026-09-01 — real craftpix.net asset packs added and curated
into the sprite set.** Five free craftpix.net packs (rocks-and-stones,
main-characters-home, path-and-road tileset, top-down-trees, top-down-bushes)
were downloaded and moved from `docs/` (wrong location) to
`apps/web/assets-source/venue/` — a new, non-public source directory to curate
from, not the sprite pipeline itself. Licence was confirmed directly against
craftpix.net's own file-licenses page: unlimited commercial/personal project
use, no attribution required, the only restriction is not reselling/
redistributing the raw source files. A new script,
`scripts/assets/curate-craftpix-decorations.py`, composites a hand-picked
subset into `apps/web/public/hackathon-venue-sprites/` under `deco-*.png`
filenames (additive — the 12 in-house-generated sprites are untouched): three
rock types (`deco-rock-1/2/3.png`, `no_shadow` variants to avoid a
grass-tinted baked shadow clashing with the sand floor) for Brandberg and
Trans-Kalahari Corridor; two cactus types plus a simple bush
(`deco-cactus-1/2.png`, `deco-bush-simple.png` — arid scrub only, matching the
real Namibian savanna/desert setting; the pack's snow/autumn variants were
skipped as not fitting) for Etosha Pan / Trans-Kalahari Corridor; and one
cropped road-tile (`deco-road-tile.png`) for Independence Avenue's plaza. All
normalized to 64×64 via nearest-neighbor to match the in-house set's size. The
54MB Trees pack (mostly non-fitting Christmas/Snow variants) and the
Main-Characters/Home pack's Tiled `.tmx` maps (`Interior1.tmx`, `Exterior.tmx`,
`Exterior — копия.tmx`) are confirmed present in `assets-source/venue/` but
were explicitly not used — this venue does not load `.tmx`, only its own JSON
map shape (§5.1). **Confirmed done, 2026-09-01** (this note previously said
"still in progress" — checked directly rather than left stale):
`apps/web/public/hackathon-venue-maps/{brandberg,etosha-pan,trans-kalahari,
lobby}.json` each have real `type: 'decoration'` objects in their `objects`
layer (`brandberg`: 3 rocks; `etosha-pan`: 2 cacti; `trans-kalahari`: 1
cactus + 1 bush; `lobby`: 2 road tiles), and every referenced sprite file
(`deco-rock-{1,2,3}.png`, `deco-cactus-{1,2}.png`, `deco-bush-simple.png`,
`deco-road-tile.png`) exists on disk under `hackathon-venue-sprites/` — no
missing-texture states.

**Routing migration — complete (2026-09-01).** The whole product used to be
one client-state page (`apps/web/app/hackathons/page.tsx`, a `View` union
switched in memory, with no real routes under `[slug]/...` at all — every
component §5 called "net new, needed" was entirely missing). That page is
now just the Events Index; every other page in the §3 route map is a real
file-based route, and every "net new" component in §5 is built and wired
against real hooks — none of it against fabricated endpoints.

Landed: `features/hackathon/utils/roomMaps.ts` (single source for room map
URLs/zone labels/`isWalkable`, deduplicated out of `page.tsx`,
`VenueRenderer.tsx`, and `VenueMapPreview.tsx`); the `Home/` folder (all 7
components) composing the Events Index; `shared/HqNav.tsx` + a minimal
`AccessibilityProvider` wired into `app/hackathons/layout.tsx` (no fuller
a11y framework existed anywhere else in `apps/web` to reuse, checked first);
every route in §3 (`create`, `[slug]`, `[slug]/register`,
`[slug]/team/[teamId]`, `[slug]/team/[teamId]/submission`, `[slug]/judge`,
`[slug]/venue` + a shared `Venue/VenueRoom.tsx` also powering
`[slug]/venue/brandberg`, `[slug]/organizer`, `[slug]/spectate`,
`[slug]/leaderboard`, `[slug]/gallery`, `[slug]/survey`); the `HostWizard/`
folder (all 5 steps); new `useEventBySlug`/`useVenueToken`/`useSurvey`
hooks; a client-side `readOnly` mode on `useVenue` for `/spectate`. A full
`npm run build` (Next.js 15.5.24) passes clean across all 13 new routes.

Real bugs found and fixed while wiring previously-dead code into these
routes, not invented for this note: `Registration/TeamSelection.tsx` was
calling a fabricated `/api/v1/hackathon/teams` endpoint and a join-by-code
path with no backend behind it at all (real routes are `events/:id/teams`
and `teams/:teamId/join-requests` — see
`apps/hackathon-team-service/src/main.ts`); `Registration/ParticipantForm.tsx`
had the same fabricated-endpoint problem (`/api/v1/hackathon/participants` —
there is no participant-profile table or route anywhere in the real
service), so it's now a local-only step with no network call, rather than
silently discarding the question of why it was fabricated in the first
place. `Onboarding/AvatarCustomizer.tsx` and
`TeamDashboard/{RoomDecoratePanel,VisibilityToggle}.tsx` were built narrower
than this doc originally implied, once their real backing data was checked:
at the time, only one static `avatar.png` sprite existed with nothing to
pick between (corrected later the same day — see "Asset Generation
Standards for Buffr HQ" below, `AvatarCustomizer.tsx` is now a real picker
over 8 original variants), no endpoint to persist a team's room color, and,
most importantly,
`VisibilityToggle` is **not** a functional toggle. A per-team opt-in
visibility column was already proposed and explicitly rejected (see "What is
deliberately out of scope for the kernel" below), so it states the real
show-all-non-draft policy instead of controlling a switch with nothing to
call. `hackathon-event-service` was also missing a `GET events/:id/surveys`
listing endpoint entirely — every other survey route is id-keyed, so
`/survey` had no way to find a survey without already knowing its id. Added
to match `listAnnouncements`' existing shape, typechecked against that
service's own `tsc -p tsconfig.json`. `/gallery` renders text-only cards
(title + description) since the real public-submissions endpoint has no
`screenshots` field to show.

Styling and copy pass: buttons, badges, and pills across the whole product
now use the pill radius (`--buffr-radius-pill`) instead of the sharp
`--hq-radius` the void/amber system otherwise uses for cards and borders —
fields got a softer rounded-square radius, and the D-pad buttons are
circular. User-facing copy was rewritten in plain, direct sentences (no em
dashes, no filler transitions); engineering comments explaining a real
decision or gap keep their own separate style and were left alone.

**Both remaining gaps closed (2026-09-01, same day).** A real server-side
SPECTATOR role now exists: `hackathon-event-service`'s venue-tokens endpoint
accepts a `spectate: true` field and honors it as a safe downgrade (it can
only lower a caller to a strictly less-privileged, read-only role, never
escalate one — the opposite direction of the `body.role` exploit already
fixed there, so trusting this particular client-asserted field is sound).
`venue-websocket-service` rejects `move`/`interact`/`chat`/`media-toggle` for
that role directly, not just via the client's own `readOnly` suppression on
`useVenue` (kept as a defense-in-depth layer, not the only enforcement now).
A judge/mentor/organizer who opens `/spectate` keeps their real role, since
`spectate` can only de-escalate a plain participant.

Sponsors were added to the Host Wizard's Prizes step (paired the same way
`EventLanding` already pairs Prizes+Sponsors on the event page, rather than
adding a 6th step) — `StepPrizes.tsx` now collects name/logo/booth and
`/hackathons/create` POSTs each to the real `events/:id/sponsors` endpoint
alongside prizes/schedule/criteria. Mentors were deliberately left out of
the wizard: `hackathon-team-service`'s real `POST events/:id/mentors` takes
an actual `user_id`, not the free-text name/title the aspirational blueprint
payload showed, and there's no user-search endpoint to back a picker for
that at event-creation time. Assigning a mentor is a real, separate
post-event workflow (an existing platform user, added once the event
exists) — not something a text field here could honestly fake.

---

## 1. Event Creation — Full API Contract & Lifecycle

### 1.1 Endpoint: `POST /api/v1/hackathon/events`

**Request Body** (all fields mandatory unless noted)

```json
{
  "name": "Buffr HQ Hackathon – Sept 2026",
  "slug": "buffr-hq-hackathon-sept-2026",
  "description": "One illustrative sample event, not a platform rule — this particular host chose to require at least one reference-bank interaction (AIS, PIS, CoF, or CoP) as their own theme. A different host is free to run an event with no reference-bank requirement at all; `theme`/`description` are free text, not validated against any fixed rule.",
  "theme": "Open",
  "theme_description": "Any solution that improves financial inclusion, payment efficiency, or regulatory compliance in Namibia. Preference given to projects that use synthetic data fault scenarios.",
  "start_date": "2026-09-26T08:00:00+02:00",
  "end_date": "2026-09-27T18:00:00+02:00",
  "timezone": "Africa/Windhoek",
  "registration_deadline": "2026-09-25T23:59:59+02:00",
  "max_teams": 50,
  "max_members_per_team": 5,
  "min_members_per_team": 2,
  "allow_individuals": false,
  "status": "DRAFT",
  "judging_groups": [
    {
      "id": "grp_payments",
      "name": "Payments & Open Banking",
      "description": "Projects focusing on AIS, PIS, CoF, CoP, or NPS FMI integrations.",
      "criteria": [
        { "name": "innovation", "weight": 25, "min": 0, "max": 10, "description": "Novelty and originality of the solution." },
        { "name": "technical", "weight": 25, "min": 0, "max": 10, "description": "Quality of code, API design, error handling, and fault scenario coverage." },
        { "name": "design", "weight": 15, "min": 0, "max": 10, "description": "User experience, interface clarity, and accessibility." },
        { "name": "impact", "weight": 25, "min": 0, "max": 10, "description": "Potential to improve financial inclusion or regulatory efficiency in Namibia." },
        { "name": "presentation", "weight": 10, "min": 0, "max": 10, "description": "Clarity and persuasiveness of the demo and pitch." }
      ]
    },
    {
      "id": "grp_lending",
      "name": "Lending & KYC / Identity",
      "description": "Projects using synthetic credit data, alternative scoring, or digital identity.",
      "criteria": [ /* same structure, weights may differ */ ]
    }
  ],
  "prizes": [
    { "place": 1, "amount": "NAD 25,000", "description": "Grand Prize – Best Overall" },
    { "place": 2, "amount": "NAD 10,000", "description": "Runner Up" },
    { "place": 3, "amount": "NAD 5,000", "description": "Third Place" },
    { "place": null, "amount": "NAD 5,000", "description": "Community Choice Award (voted by participants)" },
    { "place": null, "amount": "NAD 5,000", "description": "Best Fault-Scenario Coverage (automated from coverage grid)" }
  ],
  "mentors": [
    { "name": "Ester Nangolo", "title": "Head of Innovation, BoN", "expertise": ["regulation", "open banking"] },
    { "name": "Tomas Iindji", "title": "Fintech Lead, NAMFISA", "expertise": ["NBFI", "compliance"] },
    { "name": "Sakaria Nghishoondu", "title": "CTO, Bank Windhoek", "expertise": ["core banking", "API design"] }
  ],
  "sponsors": [
    { "name": "Bank Windhoek", "logo_url": "https://assets.buffrsandbox.com/sponsors/bw.png", "booth_id": "booth_bw" },
    { "name": "MTC Namibia", "logo_url": "https://assets.buffrsandbox.com/sponsors/mtc.png", "booth_id": "booth_mtc" }
  ],
  "schedule": [
    { "day": 1, "time": "08:00-09:00", "event": "Registration & Welcome (Independence Avenue)" },
    { "day": 1, "time": "09:00-09:30", "event": "Opening Keynote – Dune 45 Stage" },
    { "day": 1, "time": "09:30-10:00", "event": "Team Formation & Skill Matching (Etosha Pan)" },
    { "day": 1, "time": "10:00-18:00", "event": "Hacking – All team rooms open" },
    { "day": 1, "time": "13:00-14:00", "event": "Lunch Break (virtual lounge)" },
    { "day": 1, "time": "14:00-16:00", "event": "Mentor Office Hours – Welwitschia" },
    { "day": 2, "time": "08:00-12:00", "event": "Hacking continues" },
    { "day": 2, "time": "12:00-13:00", "event": "Submission deadline (13:00 sharp)" },
    { "day": 2, "time": "13:00-16:00", "event": "Judging & Demos (Brandberg + Dune 45)" },
    { "day": 2, "time": "16:00-16:30", "event": "Community Choice voting closes" },
    { "day": 2, "time": "17:00-18:00", "event": "Awards Ceremony – Dune 45 Stage" }
  ],
  "automated_screening": {
    "enabled": true,
    "rules": [
      { "type": "repo_accessible", "fail_message": "GitHub repo must be public or accessible to judges." },
      { "type": "demo_video_present", "fail_message": "Please upload a 2-minute demo video (YouTube or Vimeo)." },
      { "type": "fault_scenario_minimum", "threshold": 3, "fail_message": "At least 3 unique fault scenarios must be attempted." }
    ]
  }
}
```

**Response** (201 Created)

```json
{
  "event_id": "evt_01JABC123...",
  "slug": "buffr-hq-hackathon-sept-2026",
  "status": "DRAFT",
  "registration_token": "reg_abc123...",
  "venue_map_url": "https://assets.buffrsandbox.com/maps/evt_01JABC123_floorplan.json"
}
```

### 1.2 Event Lifecycle State Machine

```
DRAFT → (organizer publishes) → REGISTRATION_OPEN
REGISTRATION_OPEN → (deadline passes / organizer closes) → REGISTRATION_CLOSED
REGISTRATION_CLOSED → (event day start) → ACTIVE
ACTIVE → (submission deadline) → SUBMISSIONS_CLOSED
SUBMISSIONS_CLOSED → (judging complete) → JUDGING_COMPLETE
JUDGING_COMPLETE → (awards ceremony done) → COMPLETED
```

- **Transition endpoints:** `POST /events/:id/publish`, `POST /events/:id/close-registration`, `POST /events/:id/start`, `POST /events/:id/stop-judging`, `POST /events/:id/finalise`.
- Each transition triggers webhooks / email notifications to participants, judges, and mentors.

---

## 2. Registration & Team Formation — Deep UI/API Spec

### 2.1 Participant Onboarding Flow

1. **Landing page** (`/hackathon/{slug}`) — public, shows schedule, prizes, mentors, sponsors, and a **"Register Now"** button.
2. Clicking **"Register Now"** — if not logged in, redirects to Buffr's identity provider (or demo switcher). If logged in, proceeds.
3. **Registration form** (one per participant):
   - Full name (editable)
   - Email (pre-filled from profile, editable)
   - Phone number (optional)
   - Organisation (optional)
   - Job title / role
   - Skills (multi-select from predefined list: `JavaScript, Python, Java, C#, Go, Rust, React, Angular, Vue, Node.js, Django, Spring Boot, .NET, AWS, Azure, GCP, Docker, Kubernetes, SQL, NoSQL, API Design, Open Banking, RegTech, Machine Learning, Data Science, UI/UX, Product Management, Compliance, Legal`)
   - Have you built with our reference bank/API stack before? (Yes/No)
   - What excites you most about this hackathon? (free text, 200 chars)
4. After submission, they are assigned a `participant_id` and can now:
   - **Create a new team** (become captain)
   - **Browse existing teams** and request to join
   - **Wait for captain approval**

### 2.2 Team Creation API (`POST /api/v1/hackathon/teams`)

**Request** (captain's token)

```json
{
  "event_id": "evt_01JABC123...",
  "name": "Sesame Street Fintechs",
  "description": "We're building a PISP that uses CoF to provide instant merchant settlements.",
  "skills_needed": ["React", "Node.js", "Open Banking", "Docker"],
  "project_category": "Payments",
  "looking_for_members": true,
  "max_members": 5
}
```

**Response** (201)

```json
{
  "team_id": "team_abc456...",
  "join_code": "JOIN-SESAME-123",
  "captain_id": "usr_789...",
  "members": [ { "id": "usr_789", "role": "captain", "joined_at": "..." } ]
}
```

### 2.3 Joining a Team — Two Methods

**Method A — Public request**
- Participant browses `/hackathon/teams` (filter by skills_needed, category, looking_for_members).
- Clicks **"Request to Join"** — sends `POST /api/v1/hackathon/teams/{team_id}/join-requests` with body `{ "participant_id": "usr_abc" }`.
- Captain receives notification (in-app + email) and can **approve** or **reject** via `PATCH /join-requests/{id}/decide`.

**Method B — Direct invite**
- Captain generates a unique `join_code` (or uses the existing one).
- Captain shares code with a specific participant (outside the platform, e.g., via email).
- Participant goes to `/hackathon/join/{code}` and confirms — they are added immediately (no approval needed, but captain can remove later).

**Team membership rules** (enforced by service):
- A participant can only belong to one team per event.
- Max members per team = `event.max_members_per_team`.
- Captain can remove a member (but not themselves; they must transfer captaincy first).
- Captain can transfer captaincy via `PATCH /teams/{id}/captain`.

### 2.4 Team Dashboard (for captains)

- View pending join requests with accept/reject buttons.
- Edit team name, description, skills_needed, looking_for_members.
- View member list with roles.
- **Start submission** — creates a draft submission (see Section 3).

---

## 3. Submission Pipeline — Draft, Validate, Submit, Resubmit

### 3.1 Submission Data Model (aligned with hac-submission-service)

| Field | Type | Description |
|-------|------|-------------|
| `submission_id` | UUID | Primary key |
| `team_id` | UUID | Foreign key to `teams` |
| `event_id` | UUID | Foreign key to `events` |
| `title` | VARCHAR(255) | Project title |
| `description` | TEXT | Elevator pitch (max 500 chars) |
| `tech_stack` | TEXT[] | Array of technologies used |
| `repo_url` | VARCHAR(255) | GitHub/GitLab/Bitbucket URL |
| `demo_video_url` | VARCHAR(255) | YouTube / Vimeo / Loom |
| `live_demo_url` | VARCHAR(255) | Optional — deployed URL |
| `additional_notes` | TEXT | Anything judges should know |
| `screenshots` | TEXT[] | Array of image URLs (max 5) |
| `fault_coverage_evidence` | JSONB | Auto-populated from coverage grid (see Section 7) — e.g., `{"BankWindhoek": {"timeout":"passed", "consent_expired":"passed"}, ...}` |
| `status` | ENUM | `DRAFT` → `SUBMITTED` → `UNDER_REVIEW` → `SCREENING_PASSED` / `SCREENING_FAILED` → `JUDGING_IN_PROGRESS` → `SCORED` → `AWARDED` |
| `screening_results` | JSONB | Store results of automated checks (Section 3.4) |
| `submitted_at` | TIMESTAMPTZ | When status became `SUBMITTED` |
| `updated_at` | TIMESTAMPTZ | Last modification |

### 3.2 Submission Workflow (Captain only)

1. **Draft creation** — auto-created when team is formed (or captain clicks "Start Submission").
2. **Edit draft** — captain fills all fields (title, description, etc.). All fields are optional until submission.
3. **Validate** — before submission, UI calls `POST /submissions/{id}/validate` which runs automated screening (Section 3.4) without changing status — just returns pass/fail and messages.
4. **Submit** — captain clicks **"Submit for Judging"**. This changes status to `SUBMITTED` and locks editing.
   - **Deadline enforcement:** `event.submission_deadline` — if current time > deadline, submission is rejected with 422 error.
5. **Resubmission** — if screening fails, the captain can edit and resubmit (status returns to `DRAFT`, then can submit again) — only allowed before judging starts.
6. **After judging starts** — no further changes; submissions are final.

### 3.3 Submission UI Fields (mapped to API)

| UI Label | Component | API Field |
|----------|-----------|-----------|
| Project Title | Text input | `title` |
| One-liner description | Textarea (max 500) | `description` |
| Tech Stack | Multi-select tags | `tech_stack` |
| GitHub Repo URL | URL input | `repo_url` |
| Demo Video URL | URL input | `demo_video_url` |
| Live Demo URL | URL input (optional) | `live_demo_url` |
| Additional Notes | Textarea | `additional_notes` |
| Screenshots | File upload (max 5, PNG/JPG) | upload → generate URLs → store in `screenshots` |
| **Fault Coverage** | Auto-generated badge/grid (read-only) | `fault_coverage_evidence` (populated from gamification service) |

### 3.4 Automated Screening Rules (configurable per event)

Screening runs synchronously on `POST /validate` and `POST /submit`.

```python
# Pseudo-code
checks = [
    ("repo_accessible", lambda s: is_public_or_accessible(s.repo_url)),
    ("demo_video_present", lambda s: s.demo_video_url is not None and is_valid_url(s.demo_video_url)),
    ("fault_scenario_minimum", lambda s: count_passed_faults(s.fault_coverage_evidence) >= event.min_fault_scenarios),
    ("screenshots_required", lambda s: len(s.screenshots) >= 1)
]
```

Results are stored in `screening_results` as:

```json
{
  "passed": true/false,
  "checks": [
    { "name": "repo_accessible", "passed": true, "message": "OK" },
    { "name": "fault_scenario_minimum", "passed": false, "message": "Only 2 of 3 required fault scenarios passed." }
  ]
}
```

If any check fails, the submission is marked `SCREENING_FAILED`; the captain sees detailed errors and can resubmit.

---

## 4. Judging Workflow — Multi-panel, Conflict-of-Interest, Anonymous Scoring

### 4.1 Judge Onboarding & Scoped Token

- Organiser invites judges via email (or by adding them to the event).
- Each judge receives a personalised link: `/judge/join/{event_slug}?token=<scoped_jwt>`.
- The token is generated by `hackathon-judging-service` with payload:

```json
{
  "sub": "judge_abc",
  "email": "judge@example.com",
  "event_id": "evt_01JABC123...",
  "role": "judge",
  "judging_group": "grp_payments",
  "exp": 1727443200
}
```

- The token grants access **only** to:
  - The venue (restricted Brandberg room)
  - The judge dashboard (list of submissions assigned to their group)
  - Scoring endpoints
- No other platform data is accessible.

### 4.2 Judge Dashboard (inside Brandberg)

- **Submissions list** — table with columns: `Project Title`, `Team Name`, `Screening Status`, `Fault Coverage Score`, `Actions`.
- **Filtering** by `submission_id` or `team_name`.
- Clicking a row opens a **scoring panel** with:
  - Project details (description, tech stack, repo, demo video, screenshots)
  - A scorecard with sliders / number inputs for each criterion (1–10, integer or half-point)
  - A comment text area (required for each criterion, optional overall)
  - **Submit Score** button.

### 4.3 Scoring API (`POST /api/v1/hackathon/judging/scores`)

**Request** (Judge's token)

```json
{
  "event_id": "evt_01JABC123...",
  "submission_id": "sub_xyz...",
  "judge_id": "judge_abc...",
  "group": "grp_payments",
  "scores": {
    "innovation": 8,
    "technical": 7,
    "design": 9,
    "impact": 6,
    "presentation": 8
  },
  "comments": {
    "innovation": "Great use of the synthetic data to simulate cross-border payments.",
    "technical": "Clean API integration, but the error handling for `rate_limit` could be more robust.",
    "design": "Intuitive UI, but mobile responsiveness needs work.",
    "impact": "Strong potential for remittance corridors.",
    "presentation": "Clear demo, but the pitch ran over time."
  },
  "overall_comment": "Solid project — would benefit from more fault testing."
}
```

**Validation** (server-side):
- Judge must belong to the same `judging_group` as the submission's category (or a global judge if `group` is `null`).
- Conflict-of-interest guard: if `judge.organisation` matches `team.organisation`, the score is rejected with 403 `"Conflict of interest detected. You cannot score your own organisation's submission."`
- A judge can score a submission only once; subsequent calls overwrite but are logged as updates (with an `updated_at` timestamp).

### 4.4 Leaderboard Computation

- **Aggregation:** For each submission, calculate the **average** score across all judges who have scored it (within its judging group).
- **Weighting:** If some criteria have different weights (e.g., innovation 25%, technical 25%), we compute weighted average per judge, then average across judges.
- **Ranking:** Sort by average score descending. Ties broken by `fault_coverage_score` (number of passed scenarios) — this incentivises thorough testing.
- **Caching:** Leaderboard is cached for 5 minutes; updated on every new score submission.

**Endpoint:** `GET /api/v1/hackathon/judging/leaderboard/{event_id}`

**Response:**

```json
{
  "event_id": "evt_01JABC123...",
  "rankings": [
    {
      "rank": 1,
      "team_id": "team_a",
      "team_name": "Sesame Street Fintechs",
      "average_score": 9.2,
      "fault_coverage_count": 24,
      "submission_id": "sub_xyz",
      "scores_by_judge": [
        { "judge_id": "j1", "score": 9.5, "judge_name": "Ester N." },
        { "judge_id": "j2", "score": 8.9, "judge_name": "Tomas I." }
      ]
    }
  ],
  "last_updated": "2026-09-27T15:30:00+02:00"
}
```

### 4.5 Community Choice Voting (separate track)

- All participants, mentors, and sponsors receive a vote (one per person).
- They can vote for any submission (own-team voting is blocked to avoid self-bias).
- Voting opens after submission deadline and closes 1 hour before awards.
- Endpoint: `POST /api/v1/hackathon/voting` with `{ "submission_id": "sub_xyz", "voter_id": "usr_abc" }`.
- Results are hidden until the awards ceremony, then displayed as a separate leaderboard.

---

## 5. Spatial Venue — Complete Tiled-Compatible Map Configuration

### 5.1 Map File Format (JS `.tmj` compatible)

We generate a **single JSON file** per zone that defines that room's 2D top-down map (pixel-art style) — real files under `apps/web/public/hackathon-venue-maps/` (`lobby.json`, `etosha-pan.json`, `dune-45.json`, `welwitschia.json`, `brandberg.json`, `trans-kalahari.json`, `team-rooms.json`, plus one `team-room-{town}.json` per named team room). **Corrected 2026-09-01: this section previously said the frontend uses "a custom Phaser / PixiJS engine" — neither is used.** The real renderer (`apps/web/features/hackathon/components/Venue/VenueRenderer.tsx`, plus a non-interactive snapshot variant `VenueMapPreview.tsx` used on the landing page) is a hand-rolled `<canvas>` 2D context: it draws the ground/wall/object layers directly with `ctx.drawImage`/`ctx.fillRect`, with no game-engine dependency at all. If a Phaser or PixiJS migration is ever wanted, that is a real, not-yet-made architecture decision — do not assume it's already been made in either direction. The map includes:

- **Background tiles** — a custom tile set (32×32 px) with Namibia-inspired colours (sand, rock, muted greens). Real sprites (`floor-tile.png`, `wall.png`, and per-object icons) are generated via the SpriteCook API by `scripts/assets/generate-hackathon-sprites.mjs` — an earlier version of that script's `floor-tile`/`wall` prompts both said "seamless dark modern office ... texture" (no Namibia palette at all, and floor/wall were visually indistinguishable), corrected 2026-09-01 to explicit sand-vs-rock prompts with real contrast. The canvas fallback colors (used whenever a sprite fails to load) were corrected to match: sand `#d9c49c`/`#cdb98e` floor, `#3d332a` rock walls.
- **Collision layers** — walls, tables, counters that avatars cannot walk through.
- **Object layers** — interactive items (megaphones, whiteboards, booths, doors).

### 5.2 Full Map JSON (excerpt — full version will be ~500 lines)

```json
{
  "version": "1.8",
  "orientation": "orthogonal",
  "width": 40,
  "height": 30,
  "tilewidth": 32,
  "tileheight": 32,
  "tilesets": [
    {
      "name": "namibia_pack",
      "image": "https://assets.buffrsandbox.com/tilesets/namibia_pack.png",
      "tilewidth": 32,
      "tileheight": 32,
      "tilecount": 256,
      "columns": 16
    }
  ],
  "layers": [
    {
      "name": "ground",
      "type": "tilelayer",
      "data": [ /* 1200 tile indices — generated from floor plan */ ]
    },
    {
      "name": "objects",
      "type": "objectgroup",
      "objects": [
        // ---- Independence Avenue (Lobby) ----
        {
          "id": 1,
          "name": "schedule_board",
          "type": "interactive",
          "x": 5, "y": 27,
          "width": 4, "height": 2,
          "properties": {
            "action": "show_announcements",
            "api_endpoint": "/api/v1/hackathon/events/evt_01JABC123/schedule"
          }
        },
        {
          "id": 2,
          "name": "megaphone",
          "type": "interactive",
          "x": 10, "y": 27,
          "width": 2, "height": 2,
          "properties": {
            "action": "broadcast_announcement",
            "role_required": "organizer"
          }
        },
        // ---- Etosha Pan (Common Area) ----
        {
          "id": 3,
          "name": "gallery_wall",
          "type": "interactive",
          "x": 8, "y": 16,
          "width": 12, "height": 4,
          "properties": {
            "action": "show_submissions",
            "filter": "approved"
          }
        },
        {
          "id": 4,
          "name": "whiteboard",
          "type": "interactive",
          "x": 22, "y": 16,
          "width": 3, "height": 3,
          "properties": {
            "action": "open_chat",
            "channel": "etosha_pan_general"
          }
        },
        // ---- Team Rooms (cluster) ----
        {
          "id": 5,
          "name": "Swakopmund",
          "type": "team_room",
          "x": 1, "y": 8,
          "width": 5, "height": 5,
          "properties": {
            "room_color": "#1E4B63",
            "team_id": null,
            "is_private": true,
            "has_whiteboard": true
          }
        },
        // ... more team rooms (Lüderitz, Tsumeb, Rundu, Omaruru, etc.) — up to 50
        // ---- Dune 45 Stage ----
        {
          "id": 20,
          "name": "stage",
          "type": "interactive",
          "x": 16, "y": 2,
          "width": 8, "height": 4,
          "properties": {
            "action": "show_leaderboard",
            "auto_refresh": true,
            "refresh_interval": 5000
          }
        },
        // ---- Welwitschia (Mentor Office) ----
        {
          "id": 21,
          "name": "mentor_desk",
          "type": "interactive",
          "x": 33, "y": 10,
          "width": 3, "height": 3,
          "properties": {
            "action": "join_queue",
            "queue_endpoint": "/api/v1/hackathon/mentor_queue"
          }
        },
        // ---- Brandberg (Judges' Chamber - restricted) ----
        {
          "id": 22,
          "name": "brandberg_door",
          "type": "portal",
          "x": 34, "y": 18,
          "width": 2, "height": 2,
          "properties": {
            "target_room": "brandberg_interior",
            "role_required": "judge",
            "token_validator": "/api/v1/auth/validate-venue-token"
          }
        },
        // ---- Trans-Kalahari Corridor (Sponsor Booths) ----
        {
          "id": 23,
          "name": "booth_bw",
          "type": "interactive",
          "x": 5, "y": 24,
          "width": 4, "height": 2,
          "properties": {
            "action": "show_sponsor_info",
            "sponsor_id": "bank_windhoek",
            "url": "https://www.bankwindhoek.com.na"
          }
        }
      ]
    },
    {
      "name": "collision",
      "type": "objectgroup",
      "objects": [
        // walls, obstacles — coordinates omitted for brevity
      ]
    }
  ]
}
```

### 5.3 Real-time Interaction Flow (WebSocket)

- **Presence:** Each avatar's position is broadcast to all clients in the same room via the real `venue-websocket-service` (port 3046, Socket.io-based — `apps/venue-websocket-service/src/main.ts`, `apps/web/features/hackathon/hooks/useVenue.ts`).
- **Movement is server-validated (Corrected 2026-09-01):** a prior version of `handleMove` (`apps/venue-websocket-service/src/main.ts:210-245`) applied whatever `{x,y}` the client sent with zero validation — no bounds check, no wall check, no distance check, so any client could teleport anywhere or walk through walls. It now checks, per move: a single-orthogonal-tile-step distance from the avatar's last known position (`dx + dy === 1`), and a `isWalkable()` wall/bounds check (`main.ts:49-59`, ported directly from the client's own `VenueRenderer.tsx` check so client and server agree on what "walkable" means — the client-side check remains UX only). A rejected move is not broadcast; instead the server emits a new `movement-rejected` socket event to the sender only, carrying the avatar's real current position, which `apps/web/features/hackathon/hooks/useVenue.ts:166` now listens for to snap an optimistic client back in sync. Spawn position is also now real: every avatar in every room previously spawned at the same hardcoded `{x:20,y:20}`; `findSafeSpawn()` (`main.ts:67-92`) now does a ring search outward from each room's real map-center anchor, checking `isWalkable()` and other avatars' current positions, called from `handleJoin` (`main.ts:194`). Because `venue-websocket-service` runs as its own Docker container separate from `apps/web`, it cannot read `apps/web/public/hackathon-venue-maps/*.json` at runtime — the maps this validation and spawn logic need are duplicated into `apps/venue-websocket-service/src/maps/*.json` (one JSON file per room, matching the map filenames in §5.1) and loaded once at service startup via `readdirSync`/`readFileSync` (`main.ts:37-43`), not a Tiled-loader library. These are a hand-kept copy, not a shared read path — keeping them in sync when a map changes is a manual step.
- **Proximity chat/video:** **Corrected 2026-09-01 — implemented as P2P mesh WebRTC, not SFU-mediated.** When two avatars are within range, their audio/video connects directly browser-to-browser (STUN-only, Google + Cloudflare public servers, no TURN relay — a real, disclosed limitation: the ~10-20% of peer pairs behind restrictive/symmetric NATs won't connect). `venue-websocket-service` only relays WebRTC signaling (`webrtc-peer-join/leave`, `webrtc-signal`); media never passes through the server. This was a deliberate choice over an SFU, not an oversight — proximity clusters are small (2-6 people), exactly the case mesh WebRTC fits well; an SFU is the right tool for large rooms, not this. See `useVenue.ts`'s own comments for the full reasoning.
- **Object interaction:** When a user clicks an interactive object, a `message` is sent over WebSocket with `{ action: "interact", object_id: 1, user_id: "usr_abc" }`. The server validates permissions (e.g., `role_required`) and emits a corresponding UI event — e.g., opens a modal with the schedule.
- **Reconnect grace period (real, 2026-09-01):** a prior version of `venue-websocket-service` had no disconnect handling at all — a dropped connection (wifi blip, tab close) left the avatar in memory permanently, silently hidden from other clients after 30s via the existing staleness filter but never actually removed. `VenueGateway` now implements NestJS's `OnGatewayDisconnect`: on disconnect the avatar stays in place for a 15s grace window; a rejoin within that window resumes at the same position (not a fresh spawn) and cancels the pending removal; if the window expires with no reconnect, the avatar is actually removed and the departure broadcast to the room.
- **Rate limiting (real, 2026-09-01):** `move` and `interact` were previously processed with zero throttle — a buggy or malicious client spamming either would flood every other client in the room via `broadcastRoomState` on each message. A simple in-memory token bucket per socket connection (20-token burst, 10 tokens/sec refill) now silently drops over-limit messages rather than erroring or disconnecting, since this is almost always a client bug, not an attack worth a harsher response.

---

## 6. Interactive Objects — Behaviour Specifications

Each object type implements a standard interface:

```typescript
interface InteractiveObject {
  id: number;
  name: string;
  type: 'schedule_board' | 'megaphone' | 'gallery_wall' | 'whiteboard' | 'stage' | 'mentor_desk' | 'portal' | 'booth' | 'team_room_door';
  x: number; y: number; width: number; height: number;
  properties: Record<string, any>;
  onInteract(user: User, context: VenueContext): Promise<UIResponse>;
  onEnter(user: User): void;
  onLeave(user: User): void;
  getState(): object;
}
```

### 6.1 Behaviour Details

| Object | Behaviour |
|--------|-----------|
| **Schedule Board** | Fetches `event.schedule` and displays as a scrollable list with current/upcoming highlighted. |
| **Megaphone** | Only visible to organisers. Opens a text input to broadcast a message; calls `POST /announcements` — all users see a toast notification. |
| **Gallery Wall** | Shows all approved submissions (title, team, one-liner, screenshot). Clicking opens full submission detail (read-only). |
| **Whiteboard** | Opens a shared text/emoji chat (no persistence across events — ephemeral for the session). |
| **Stage** | Displays the leaderboard with rank movements animated (smooth transitions). Also shows countdown timer to next scheduled event. |
| **Mentor Desk** | Opens a queue system — user clicks "Join Queue"; server adds them to `mentor_queue` and notifies the mentor. Mentor can accept (start 1:1 call) or skip. |
| **Portal** | Teleports the avatar to another room (e.g., Brandberg interior). Requires token validation; if invalid, shows "Access Denied" and bounces them back. |
| **Booth** | Shows sponsor info (name, description, website link). Optional: click to request a meeting with sponsor (email form). |
| **Team Room Door** | Only members of the assigned team can enter. Others see "This room is private." Inside, there's a whiteboard and a shared code editor (if we integrate). |

---

## 7. Gamification Engine — Tables, Badge Logic, Coverage Grid

All gamification lives in the `gamification` schema, physically separated from `public`
(regulatory evidence). **No foreign keys** cross that boundary — enforced by a pre-commit
hook. Wiebe schema rules apply here exactly as everywhere else in this codebase
(`CLAUDE.md` §2, `docs/schema.md`): client-generated `VARCHAR(36)` ids, `org_id` on every
operational table, soft delete, and — the point this section previously got wrong —
**zero database triggers and zero stored procedures for business logic.** An earlier
draft of this section specified a `CREATE TRIGGER` that auto-awarded badges on
`UPDATE OF passed`. That is a standing-rule violation (`CLAUDE.md` §2: "If you find a
trigger, flag it as a critical finding and move the logic to the app layer before
proceeding") and has been corrected below: badge-award logic is an application-code
step, executed in the same request handler that writes `coverage_grid.passed = true`.

### 7.1 Schema (PostgreSQL) — corrected, no triggers/functions/cascades

```sql
CREATE SCHEMA IF NOT EXISTS gamification;

-- Coverage Grid (per workspace) — tracks which fault scenarios a team has attempted
CREATE TABLE gamification.coverage_grid (
  id VARCHAR(36) PRIMARY KEY,
  org_id VARCHAR(36) NOT NULL,
  workspace_id VARCHAR(36) NOT NULL,
  institution VARCHAR(50) NOT NULL,
  error_behavior VARCHAR(50) NOT NULL,
  attempted BOOLEAN NOT NULL DEFAULT FALSE,
  passed BOOLEAN NOT NULL DEFAULT FALSE,
  last_attempted_at TIMESTAMPTZ,
  attempt_count INTEGER NOT NULL DEFAULT 0,
  first_passed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, institution, error_behavior)
);

-- Badges Earned (system awards per workspace) — append-only, written by app code
CREATE TABLE gamification.badges_earned (
  id VARCHAR(36) PRIMARY KEY,
  org_id VARCHAR(36) NOT NULL,
  workspace_id VARCHAR(36) NOT NULL,
  badge_type VARCHAR(50) NOT NULL,
  earned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  UNIQUE (workspace_id, badge_type)
);

-- Hackathon-specific badges (team level)
CREATE TABLE gamification.hackathon_badges (
  id VARCHAR(36) PRIMARY KEY,
  org_id VARCHAR(36) NOT NULL,
  team_id VARCHAR(36) NOT NULL,
  badge_type VARCHAR(50) NOT NULL,
  awarded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  judging_group VARCHAR(50),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);

-- Leaderboard Snapshot (cached for performance) — append-only
CREATE TABLE gamification.leaderboard_snapshots (
  id VARCHAR(36) PRIMARY KEY,
  org_id VARCHAR(36) NOT NULL,
  event_id VARCHAR(36) NOT NULL,
  snapshot_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  rankings JSONB NOT NULL
);

-- Venue Engagement (separate from audit — gamification/UX only) — append-only
CREATE TABLE gamification.venue_engagement (
  id VARCHAR(36) PRIMARY KEY,
  org_id VARCHAR(36) NOT NULL,
  event_id VARCHAR(36) NOT NULL,
  user_id VARCHAR(36),
  room VARCHAR(100),
  action VARCHAR(50),
  object_id INTEGER,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

No FK `REFERENCES public.workspaces(id)` / `public.hackathon_teams(id)` /
`public.hackathon_events(id)` — those would cross the documented gamification/public
schema boundary the pre-commit hook enforces, and (per the unbundle standing rule)
cross-service references stay soft `VARCHAR(36)` ids validated over HTTP by the owning
service, not a Postgres FK. `ON DELETE CASCADE` is never used in this codebase; a
workspace/team/event delete does not need to cascade here because these are soft-deleted
records elsewhere in the schema, not hard-deleted — a stale gamification row referencing
a soft-deleted parent is harmless and stays queryable for historical badge display.

### 7.1.1 Badge-award logic (application code, not a trigger)

The threshold check that an earlier draft put in a `CREATE TRIGGER` is a single function
in whichever service owns the write to `coverage_grid.passed` (the Evaluation-workspace
scenario-run handler), called synchronously right after that write, in the same request:

```ts
async function recordScenarioResult(workspaceId: string, orgId: string, institution: string, errorBehavior: string, passed: boolean) {
  await pool.query(
    `INSERT INTO gamification.coverage_grid (id, org_id, workspace_id, institution, error_behavior, attempted, passed, attempt_count, last_attempted_at, first_passed_at)
     VALUES ($1, $2, $3, $4, $5, TRUE, $6, 1, now(), CASE WHEN $6 THEN now() END)
     ON CONFLICT (workspace_id, institution, error_behavior) DO UPDATE SET
       attempted = TRUE, passed = gamification.coverage_grid.passed OR EXCLUDED.passed,
       attempt_count = gamification.coverage_grid.attempt_count + 1,
       last_attempted_at = now(),
       first_passed_at = COALESCE(gamification.coverage_grid.first_passed_at, CASE WHEN EXCLUDED.passed THEN now() END)`,
    [randomUUID(), orgId, workspaceId, institution, errorBehavior, passed],
  );
  if (passed) await awardCoverageBadgesIfEarned(workspaceId, orgId);
}

async function awardCoverageBadgesIfEarned(workspaceId: string, orgId: string) {
  const { rows } = await pool.query(
    `SELECT COUNT(*)::int AS n FROM gamification.coverage_grid WHERE workspace_id = $1 AND passed = TRUE`,
    [workspaceId],
  );
  const count = rows[0].n;
  const badgeType = count >= 25 ? 'full_coverage' : count >= 15 ? 'fault_coverage_15' : count >= 10 ? 'fault_coverage_10' : null;
  if (!badgeType) return;
  await pool.query(
    `INSERT INTO gamification.badges_earned (id, org_id, workspace_id, badge_type, metadata)
     VALUES ($1, $2, $3, $4, $5) ON CONFLICT (workspace_id, badge_type) DO NOTHING`,
    [randomUUID(), orgId, workspaceId, badgeType, JSON.stringify({ coverage_count: count })],
  );
}
```

Same outcome as the trigger, same transaction boundary (the caller's request), zero
database-side procedural code — auditable and testable the same way as every other
status transition in this codebase.

### 7.2 Coverage Grid UI (inside Evaluation Workspace)

- Displayed as a **heatmap table**:
  - Rows: institutions (5)
  - Columns: error behaviors (5)
  - Each cell shows a plain glyph, not an emoji (standing rule: no emojis in UI copy —
    `CLAUDE.md` §4): an open circle for not attempted, a filled triangle (amber) for
    attempted-but-not-passed, a filled circle (emerald) for passed.
  - Tooltip on hover shows last attempt timestamp and attempt count.
- A progress bar at top: `Coverage: 12/25 (48%)`
- When 100% is reached, a badge appears with text: *"Fault Master — you've covered every
  scenario!"* (no confetti/celebratory animation library dependency implied — a CSS
  transition on the badge reveal is sufficient)

### 7.3 Hackathon Leaderboard Gamification

- **Live rank movement:** When a new score is submitted, the leaderboard re-computes and **animates** rank changes (e.g., a team jumps from #5 to #2 — the row slides up with a glow effect).
- **Top 3 badges** awarded immediately after judging ends (triggered by event state change to `JUDGING_COMPLETE`).
- **Community Choice badge** awarded after voting ends.
- All badges appear on the team's profile and in the marketplace (if the vendor opts in).

**Badge iconography (2026-09-01):** the `Badge` component
(`apps/web/features/hackathon/components/shared/Badge.tsx`) previously rendered a plain
colored text pill with no icon. It now renders an inline SVG medallion (checkmark inside
a circle, tinted bronze/silver/gold for the `FAULT_COVERAGE_*` tiers, gray when unearned)
next to the label, keyed off a `type` prop passed from the badge type string. Fixed-list
tier colors live in the component, not a config table — this is presentational only, no
schema change. If new badge types beyond `FAULT_COVERAGE_{BRONZE,SILVER,GOLD}` ship, add
their tier to `TIER_COLORS` in the same file rather than growing an unrelated table.

---

## 8. Authentication & Authorisation — Scoped Tokens, Roles, Permissions Matrix

### 8.1 Identity Model (existing Buffr identity-service)

- **User** — `user_id`, `email`, `name`, `organisation`, `roles[]` (global, e.g., `admin`, `regulator`).
- **Event-scoped roles** — stored in `hackathon_participants` table:
  - `role VARCHAR(30)` — `type_definition` domain `hackathon_participant_role`
    (`participant`, `captain`, `judge`, `mentor`, `organizer`, `observer`), never a
    native Postgres `ENUM` (Wiebe rule: fixed lists are config rows, not enum types —
    `CLAUDE.md` §2)
  - `judging_group` (if judge)
  - `team_id` (if participant/captain)

### 8.2 Venue Tokens (separate from main session)

**Corrected 2026-09-01 (twice).** First correction, earlier this session: the
original design (unsigned JWT-shaped JSON a client could forge by hand) was
replaced with a real opaque bearer token — `POST /events/:id/venue-tokens` on
`hackathon-event-service` generates 24 random bytes, stores only its SHA-256
hash (`hackathon_venue_tokens`, migration `0062`), and returns the raw token
once, the same pattern `identity-service` already uses for session tokens.

**Second correction, same day, more serious:** that endpoint still trusted a
client-supplied `role` field verbatim — `POST /events/:id/venue-tokens` with
`{"role": "ORGANIZER"}` in the body minted a real, valid, hashed token with
organizer power (Brandberg entry, and once the real Organizer Console shipped,
mute/kick moderation) regardless of whether the caller held any such duty for
the event. The only thing standing between "any authenticated request" and
full organizer/judge access was a client-side role guess
(`VENUE_ROLE_BY_PERSONA_ROLE` in `apps/web/app/hackathons/page.tsx`, itself a
category error — it mapped Buffr *Sandbox's* demo-persona roles
[`FINTECH_USER`/`VENDOR`/`BANK_OPS`/`REGULATOR`/`PLATFORM_ADMIN`] onto Buffr
*HQ's* real, unrelated role domain), which doesn't constrain a direct request
to the endpoint at all.

**Real fix:** `body.role` is now ignored entirely for role assignment. The
endpoint derives role itself from real data, checked in this order:
1. `JUDGE` if `sub` appears in `GET /events/:id/judges` (hackathon-judging-service).
2. `MENTOR` if `sub` appears in `GET /events/:id/mentors` (hackathon-team-service).
3. `ORGANIZER` if the caller's `x-org-id` matches the event's own `org_id` (same
   coarse org-membership check already used to authorize judge/mentor
   assignment elsewhere in this service family — there's no dedicated
   `hackathon_organizers` table).
4. `PARTICIPANT` otherwise.

The client (`apps/web/app/hackathons/page.tsx`) no longer sends a `role` at
all — it reads back whatever the server actually granted, and the Organizer
Console button is always shown (server-side denial is real; a UI-level guess
was never the actual security boundary and shouldn't be treated as one).

### 8.3 Permission Matrix (simplified)

| Action | Required Role |
|--------|---------------|
| Register for event | Any authenticated user |
| Create team | Any authenticated user (if registration open) |
| Join team | Any authenticated user (captain approval needed) |
| Edit team / manage members | Captain only |
| Submit project | Captain only |
| View submissions (gallery) | Any authenticated user (if submissions are approved) |
| Score submissions | Judge (assigned to group) |
| View leaderboard | Any authenticated user |
| Broadcast announcement | Organizer only |
| Moderate venue (mute/kick) | Organizer only |
| Enter Brandberg | Judge or Organizer *(corrected 2026-09-01 — `RESTRICTED_ROOMS` in `venue-websocket-service/src/main.ts` only checked `['JUDGE']`, not matching this row; now checks `['JUDGE', 'ORGANIZER']`)* |
| Enter any team room | Team member of that room, or Organizer |
| Access mentor queue | Any participant |

---

## 9. Frontend Component Library — Exact React Components & State Machines

**Corrected 2026-09-01: this module is real and built, not a future plan** — the
tree below was written prospectively and has since diverged from the actual repo in
a few ways worth knowing before trusting it verbatim: the real path is
`apps/web/features/hackathon/` (no `src/`); `VenueRenderer.tsx` is a hand-rolled
`<canvas>` 2D renderer, not a Phaser/PixiJS wrapper (see §5.1); `Venue/` also has a
non-interactive `VenueMapPreview.tsx` (used on the landing page) and `MediaPanel.tsx`
(peer-to-peer proximity video/voice) not listed below; state lives in plain React
hooks (`useEvents`, `useEvent`, `useEventExtras`, `useTeam`, `useSubmissions`,
`useJudging`, `useVenue`, `useTeamGamification`), not Redux/Zustand slices or a
`useVenueWebSocket` hook. All of `EventLanding/`, the venue view's chrome, and the
rest of the hackathon feature now render through a real "void/ink/amber" design
token system in `apps/web/app/globals.css` (`--hq-void`, `--hq-void-raised`,
`--hq-border`, `--hq-ink`, `--hq-ink-muted`, `--hq-amber`, `--hq-amber-dim`,
`--hq-ember`, `--hq-signal-green`, plus `--hq-shadow-*`/`--hq-gami-violet`
added 2026-09-01) — not raw Tailwind gray/amber/emerald utilities. Flipped
from dark to light 2026-09-01 (values only; names unchanged), after checking
gather.town's real site as a reference (light ground, white raised cards,
dark ink text, saturated accent buttons).

Same-day layout fixes so the landing page doesn't read as bare on a wide
viewport: `.hq-main` (exclusive to this layout, `apps/web/app/
hackathons/layout.tsx`) narrowed from `max-width: 1440px` to `860px` — at
1440px, real content (the venue preview, the empty-state card) sat stranded
in the top-left corner of a mostly-blank page no matter how the cards
themselves were styled. `.hq-venue-preview`'s wrapper needed an explicit
`max-width: 560px` (matching the frame's own aspect-ratio-derived width) —
`width: fit-content` alone wasn't sufficient because the caption row's
un-wrapped preferred width was wider than the map, and `flex-wrap` doesn't
shrink a flex item's contribution to a parent's intrinsic-size calculation,
so the wrapper kept stretching past the map and leaving dead space on the
right. `EmptyState` (`apps/web/components/ui.tsx`) gained a scoped
`.hq-shell .empty-state` treatment (icon dot, centered text, dashed border)
instead of a flat left-aligned box. The Buffr HQ topbar
(`hackathons/layout.tsx`) also gained a second link, "About HQ", pointing at
the marketing site's real `/hackathons` page via a new `NEXT_PUBLIC_
MARKETING_URL` env var (defaults to `https://buffrsandbox.com`; add
`http://localhost:3101` to a real `.env.local` for local testing — the
`.env.local.example` addition alone doesn't reach a running dev server).

**On `--hq-*` vs `brand/tokens.css` — deliberately separate, not divergent.**
`apps/web/app/globals.css` imports the monorepo-root `brand/tokens.css` (the
canonical `--buffr-*` primitives shared by every app: Sandbox-wide color,
spacing, radius, font, shadow, easing — `.hq-shell` itself still reuses
`--buffr-space-*`/`--buffr-font-mono`/`--buffr-ease` directly). `--hq-*` is a
second, intentionally separate namespace layered on top, scoped to Buffr HQ
only — `brand/tokens.css` has zero `--hq-*` entries and should stay that way.
Buffr HQ's venue/amber palette is not Buffr Sandbox's brand; moving it into
the shared root file would leak HQ-specific styling into every Sandbox
console page and the marketing site, which import the same file for
unrelated reasons. If a future proposal suggests unifying these, that's a
real, deliberate call to make explicitly — not a bug to silently fix.

The tree itself is still directionally accurate for what exists per area:

```
apps/web/src/features/hackathon/
├── components/
│   ├── EventLanding/
│   │   ├── Hero.tsx
│   │   ├── Schedule.tsx
│   │   ├── Prizes.tsx
│   │   ├── Sponsors.tsx
│   │   └── RegisterButton.tsx
│   ├── Registration/
│   │   ├── ParticipantForm.tsx
│   │   └── TeamSelection.tsx
│   ├── TeamDashboard/
│   │   ├── TeamInfo.tsx
│   │   ├── MemberList.tsx
│   │   ├── JoinRequests.tsx
│   │   └── SubmissionPreview.tsx
│   ├── Judging/
│   │   ├── JudgeDashboard.tsx
│   │   ├── Scorecard.tsx
│   │   └── ConflictOfInterestGuard.tsx
│   ├── Venue/
│   │   ├── VenueRenderer.tsx (hand-rolled canvas 2D, no game-engine dependency)
│   │   ├── Avatar.tsx
│   │   ├── InteractiveObject.tsx
│   │   ├── ChatOverlay.tsx
│   │   ├── LeaderboardOverlay.tsx
│   │   └── QueueModal.tsx
│   └── shared/
│       ├── Badge.tsx
│       ├── CoverageGrid.tsx
│       ├── LeaderboardTable.tsx
│       └── CountdownTimer.tsx
├── hooks/
│   ├── useEvent.ts
│   ├── useTeam.ts
│   ├── useSubmissions.ts
│   ├── useJudging.ts
│   └── useVenueWebSocket.ts
├── state/
│   ├── eventSlice.ts (Redux / Zustand)
│   ├── teamSlice.ts
│   ├── submissionSlice.ts
│   ├── judgingSlice.ts
│   └── venueSlice.ts
└── utils/
    ├── apiClient.ts
    └── types.ts
```

### 9.1 Venue WebSocket Hook

```typescript
type VenueState =
  | { status: 'disconnected' }
  | { status: 'connecting' }
  | { status: 'connected'; room: string; avatarPosition: {x: number; y: number}; nearbyUsers: User[] }
  | { status: 'error'; message: string };

const useVenue = (eventId: string, token: string) => {
  const [state, setState] = useState<VenueState>({ status: 'disconnected' });
  const ws = useRef<WebSocket>(null);

  useEffect(() => {
    ws.current = new WebSocket(`wss://api.buffrsandbox.com/venue/${eventId}?token=${token}`);
    ws.current.onopen = () => setState({ status: 'connected', room: 'lobby', avatarPosition: {x: 20, y: 20}, nearbyUsers: [] });
    ws.current.onmessage = (ev) => {
      const data = JSON.parse(ev.data);
      if (data.type === 'position_update') {
        // update nearby users
      }
      if (data.type === 'interaction_result') {
        // open modal / show data
      }
    };
    return () => ws.current?.close();
  }, [eventId, token]);

  const interact = (objectId: number) => {
    ws.current?.send(JSON.stringify({ type: 'interact', objectId }));
  };

  const moveTo = (x: number, y: number) => {
    ws.current?.send(JSON.stringify({ type: 'move', x, y }));
  };

  return { state, interact, moveTo };
};
```

### 9.2 Coverage Grid Component (used inside Evaluation)

```tsx
<CoverageGrid
  workspaceId={workspaceId}
  onCellClick={(institution, behavior) => {
    openFaultConsole(institution, behavior);
  }}
  renderCell={(status) => {
    if (status === 'passed') return <CheckCircle color="#2F6B4F" />;
    if (status === 'attempted') return <WarningAmber color="#C9820A" />;
    return <CircleOutlined color="#D3D7DA" />;
  }}
/>
```

---

## 10. Backend Service Orchestration — Sequence Diagrams & Error Handling

### 10.1 Submission Flow (Captain → Team → Submission → Screening)

```
Captain (FE)          Team-Service          Submission-Service        Screening-Service        Event-Service
    |                      |                        |                         |                      |
    |--PATCH /teams/update->|                        |                         |                      |
    |<--200 OK------------|                         |                         |                      |
    |                      |                        |                         |                      |
    |--POST /submissions/create (draft)----------->|                         |                      |
    |                      |<--201 Created---------|                         |                      |
    |                      |                        |                         |                      |
    |--POST /submissions/validate (draft)--------->|                         |                      |
    |                      |                        |--validate rules--------->|                      |
    |                      |                        |<--results--------------|                      |
    |<--200 (pass/fail)---|                        |                         |                      |
    |                      |                        |                         |                      |
    |--POST /submissions/submit (draft)------------>|                         |                      |
    |                      |                        |--run screening----------->|                      |
    |                      |                        |<--pass/fail------------|                      |
    |                      |                        |--update status to SUBMITTED|                      |
    |                      |                        |--send event: submission_submitted--->|          |
    |<--201 (submitted)---|                        |                         |                      |
```

**Error handling:**
- If screening fails, we return `422 Unprocessable Entity` with a list of errors.
- If deadline passed, return `409 Conflict`.
- If team not captain, return `403 Forbidden`.

### 10.2 Judge Scoring Flow

```
Judge (FE)         Judge-Service        Submission-Service       Leaderboard-Service       Event-Service
    |                    |                      |                         |                      |
    |--POST /scores------>|                      |                         |                      |
    |                    |--verify token & group |                         |                      |
    |                    |--check conflict-------> (team org match)        |                      |
    |                    |<--pass/ fail         |                         |                      |
    |                    |--store score in DB--->|                         |                      |
    |                    |--trigger leaderboard recalc-------------------->|                      |
    |                    |                      |                         |--cache new rankings  |
    |                    |                      |                         |--push to WebSocket ->| (to all clients)
    |<--200 OK-----------|                      |                         |                      |
```

**Idempotency:** If a judge rescores, we update the existing record and increment a `version` field. Leaderboard recompute is idempotent.

---

## 11. Infrastructure & Scaling — Stateful Compute, Media SFU, CDN

**Correction (2026-09-01): there is no `media-sfu`/Mediasoup service, real or planned
as such — proximity video/voice shipped as P2P mesh WebRTC instead** (see §5.3).
The rest of this section (Kubernetes, HAProxy, Prometheus/Grafana, CDN) is still
design only, not a live deployment — don't read the SFU-specific bullets below as
current or as a near-term plan; they describe an architecture the project didn't
end up building.

### 11.1 Deployment Architecture

- **Kubernetes cluster** (on-prem or AWS EKS) — all services are stateless except the database and the SFU.
- **Services:**
  - `hackathon-event-service`, `hackathon-team-service`, `hackathon-submission-service`, `hackathon-judging-service` — stateless NestJS apps, scaled horizontally.
  - `venue-websocket-service` (real, port 3046) — stateful (stores room/position state in memory; Redis-backed failover status not verified).
  - ~~`media-sfu` — self-hosted using Mediasoup; each room spawns a separate worker.~~ Not built — superseded by P2P mesh WebRTC (§5.3).
  - `postgresql` — RDS with read replicas for reporting.
  - `redis` — for caching leaderboard, session store, and pub/sub between WebSocket nodes.
  - `minio` / S3 — for storing screenshots, map tilesets, and sponsor assets.

### 11.2 Scaling Targets

- **Concurrent users:** 500 (participants + observers) — we design for 1,000.
- **WebSocket connections:** HAProxy + `venue-websocket` handles up to 2,000 connections; we use HAProxy to distribute.
- **Media SFU:** Each worker handles up to 50 concurrent audio/video streams (4 workers per node, auto-scale based on CPU).
- **Leaderboard cache:** Updated every 5 seconds during judging; stored in Redis with a TTL of 10 seconds.

### 11.3 CDN & Asset Optimisation

- All static assets (tilesets, sponsor logos) are served from a CDN (CloudFront) with cache-control headers.
- Map JSON is versioned and pre-generated at event creation; updated only if the organiser modifies the floor plan.

### 11.4 Monitoring & Alerting

- **Prometheus + Grafana** dashboards for:
  - WebSocket connection count
  - SFU CPU/memory
  - API latency (p95)
  - Error rates (4xx, 5xx)
- **Alert rules:**
  - WebSocket connection drop > 10% over 1 min → PagerDuty alert.
  - SFU CPU > 80% → auto-scale up.
  - Submission API latency > 2s → investigate.

---

## 12. Launch, Monitoring, & Post-Event Analytics

### 12.1 Pre-Event Checklist (T-7 days)

- [ ] Create event via the API (using the payload above).
- [ ] Upload map JSON and tilesets to CDN.
- [ ] Configure email templates (registration confirmation, submission reminders, judge invitations).
- [ ] Run load test: simulate 100 users moving and chatting in the venue (using Artillery).
- [ ] Verify scoped token issuance and validation.
- [ ] Set up mentor queues and test notifications.
- [ ] Dry-run the screening pipeline.
- [ ] Invite judges and mentors; confirm they can log in.

### 12.2 Live Event Support

- **Organiser dashboard** — shows real-time metrics:
  - Number of registered participants
  - Number of teams formed
  - Submissions received (draft vs. submitted)
  - Leaderboard live (if judging started)
  - Venue occupancy per room
- **Moderation tools** — in the organiser panel:
  - Mute / kick a user from the venue.
  - Force-close a team room if needed.
  - Broadcast an emergency announcement (overrides all other UI).

### 12.3 Post-Event Analytics

After the event, organisers can download a **comprehensive report** (PDF + CSV) containing:

- Participant demographics (org, role, skills)
- Team formation patterns (self-formed vs. platform-matched)
- Submission quality metrics (screening pass/fail rates)
- Judge score distributions per criterion
- Fault coverage statistics across all teams (anonymised)
- Venue engagement heatmap (which rooms were most visited, when)
- Badge achievement rates
- Survey results (we will send a post-event survey to all participants)

All this data lives in the `gamification` and `hackathon` schemas, **never** in `ObservationRecord`. It is used **only** to improve future hackathons and to demonstrate platform engagement to sponsors and regulators — never as regulatory evidence.

---

## Schema Reconciliation (2026-09-01)

Read in full, not re-derived from memory, before any of the work below: every
hackathon/gamification migration (`0008`, `0013`, `0014`, `0016`, `0056`,
`0057`, `0062`–`0066`), every route handler in
`apps/hackathon-{event,team,submission,judging}-service/src/main.ts` and
`apps/venue-websocket-service/src/main.ts`, plus `docs/sitemap.md`,
`docs/service-boundaries.md`, and `docs/open-questions.md`. Findings below —
divergences are written down, not silently corrected in place.

**1. `hackathon_event_status` domain — this doc and the live code disagree,
and the doc was wrong.** Line "`hackathon_event_status` domain: `DRAFT →
OPEN → JUDGING → CLOSED`" below matches `0008_hackathon.sql`'s seeded
`type_definition` rows, but `hackathon_event_status` has no CHECK/FK against
that config table — `hackathon_events.status` is a free VARCHAR(32), and the
actual authority is `hackathon-event-service/src/main.ts`'s in-memory
`VALID_TRANSITIONS` object, which is a **completely different set of
strings**: `DRAFT → REGISTRATION_OPEN → REGISTRATION_CLOSED → ACTIVE →
SUBMISSIONS_CLOSED → JUDGING → COMPLETED`. The `type_definition` seed rows
are stale decoration nobody reads. This is not cosmetic — the Host Wizard's
publish step (`app/hackathons/create/page.tsx`) called
`transition({ status: 'OPEN' })`, which the real code rejects
(`invalid_transition`, since `DRAFT` only allows `REGISTRATION_OPEN`), and
`Home/LiveEventsStrip.tsx`/`StatsBand.tsx` filtered on `status === 'OPEN' ||
status === 'JUDGING'`, which would never match a single real event. Both are
fixed in this pass (see the changelog below) to use the real domain.

**2. Organizer occupancy — a real data source exists, but two things stood
between it and a working endpoint.** `gamification.venue_engagement` (`0056`)
is real and already written on every `join`/`interact`/`chat`
(`persistEngagement()` in `venue-websocket-service`), so the earlier note
"no data source exists" was only half true — a log exists, just no read
path. Two bugs, not one, blocked building that read path directly:
(a) `VenueGateway` already had a `@Post('engagement')` handler, but the
class is registered only in the module's `providers` array, never
`controllers` — NestJS never wires HTTP routes for a provider-only class, so
that endpoint was dead, unreachable code, not a working one nobody had
called yet; (b) far more seriously, the gateway's live in-memory room state
(`private rooms = new Map<string, Map<string, AvatarState>>()`) is keyed by
**plain room name only** (`lobby`, `brandberg`, ...), while the socket.io
broadcast channel it emits to is correctly scoped as `` `${eventId}:${room}` ``.
Every event reuses the same fixed set of room names, so two events live at
the same time would silently share one `AvatarState` roster per room name —
`broadcastRoomState()` filters that shared roster only by `lastSeen`, never
by `eventId`, so participants in Event A's lobby would receive Event B's
avatar positions (and vice versa) as long as both happened to be open at
once. This is a real cross-event isolation bug in the live socket layer,
not previously documented anywhere in this repo. Fixed in this pass by
keying every room-state map (`rooms`, `pendingRemovals`,
`activeMediaPairs`) on the composite `` `${eventId}::${room}` `` string
instead of `room` alone, and adding a real `GET events/:id/occupancy`
endpoint on a genuine `@Controller` (not the gateway class) that reads the
gateway's roster through a small injected accessor.

**3. Confirmed correct — no divergence found, despite being worth
double-checking.** `useTeamGamification.ts`'s `CoverageGridCell` shape
(`institution`/`behavior`/`attempted`/`passed`) matches
`gamification.hackathon_team_fault_coverage` (`0063`) and
`hackathon-team-service`'s `teamCoverage`/`teamBadges` queries exactly, badge
type matches `gamification.hackathon_badges` (`0056`) exactly.
`QueueModal.tsx` already calls the real
`POST events/:id/mentor-queue` (`0064`), and its response field
(`queue_position`) matches the real handler's return shape exactly — no
hypothetical `/mentor-queue` path was ever wired. `ChatOverlay.tsx`'s
three-tab model (`nearby`/`team`/`mentor`) matches `0066_hackathon_chat.sql`'s
real `TEAM`/`MENTOR_DM`-persist-plus-ephemeral-nearby model exactly — it does
not imply a tier that isn't real.

**4. Real gap found in what WAS built: the Team chat tab is permanently
disabled in practice.** `ChatOverlay` correctly disables its Team/Mentor tabs
when it isn't given a `teamId`/`mentorPeerUserId` — but `Venue/VenueRoom.tsx`
never passed either, because nothing anywhere resolved "which team is the
connected participant on" for the current event. No such lookup endpoint
existed. `hackathon_team_members` (`0014`) already has a real index on
`user_id`, so this pass adds one cheap, real endpoint
(`GET events/:id/my-team?user_id=`) to `hackathon-team-service` and wires it
into `VenueRoom.tsx` — the Team tab now actually works for a real team
member. The Mentor DM tab is left disabled: there's no mentor-picker UI to
choose a specific mentor to DM, and building a real one is separate,
un-scoped work, not something to fake with a placeholder peer id.

**5. Community Choice Voting — a complete, real backend existed with zero
frontend anywhere wired to it.** `hackathon_votes` (`0057`) plus
`hackathon-judging-service`'s `POST voting` (blocks voting for your own
team via `isTeamMember`) and `GET events/:id/votes` (per-submission counts)
are fully real and already working — this was missed entirely in the prior
pass, not merely deferred. Added in this pass: a vote button on `/gallery`
wired to both real endpoints.

**6. `hackathon_submission_comments` (`0016`)** has real
`POST`/`GET submissions/:id/comments` endpoints on
`hackathon-submission-service` with no frontend UI anywhere. Left as an
explicitly deferred gap in this pass — lower priority than 1–5 above, not
silently dropped.

**7. XP — genuinely absent, confirmed by reading every migration from `0056`
to `0066` line by line, not assumed.** No xp/points column or table exists
anywhere. `shared/XpBar.tsx` (built in the prior pass) was never actually a
fabricated-data problem despite its name — it already renders real
fault-coverage-passed-count data, labeled "Fault coverage," not an invented
XP number, and it just wasn't wired into any route. No new migration is
scoped for this pass (a real XP ledger is a genuine, separate feature
decision, not a one-line fix); the existing, honest component is wired into
the Team Dashboard in this pass instead of adding schema for a feature this
document never actually specified the reward rules for.

**8. Docs found stale during this reconciliation, corrected/flagged
separately:** `docs/sitemap.md` still describes an old flat `/hackathons`
route shape (`/hackathons/events/:id/register`, `/hackathons/events/:id/teams`,
etc.) under both the marketing and product-app sections — it predates the
real 13-route `apps/web/app/hackathons/[slug]/...` structure entirely and is
corrected in this pass. `docs/service-boundaries.md`'s hackathon-split
section states "no websocket/event-bus pattern exists anywhere in this
codebase" (true when written, in the context of what the 4-way split did
NOT add) — that sentence is now stale since `venue-websocket-service` is a
real, live websocket service; noted here rather than silently left
contradicting itself, though editing that file is out of scope for this
pass.

**9. Room capacity is derived from shared map dimensions, not measured
per-room — checked to be accurate today, not merely simplified.** Every
file in `public/hackathon-venue-maps/` (all 6 shared zones, the
`team-rooms` hub, all 4 named team-room instances) was read directly and
confirmed 40x30 = 1200 tiles, so `roomMaps.ts`'s `ROOM_CAPACITY` constant is
one shared value because every room genuinely is the same size right now,
not because per-room data was skipped. See "Venue Sizing, Capacity & Zone
Design Standards" below for the full research and the real gap this
surfaced (team rooms are the right *size* for the formula's math but the
wrong *size for their purpose* — 2-5 occupants in a room formula-sized for
30-60).

---

## Changelog — 2026-09-01, schema reconciliation + gap closure pass

Per-item detail lives in Schema Reconciliation above and inline at each
touched file; this is the flat list for anyone scanning history.

**Backend / schema:**
- Added `0067_hackathon_team_members_role.sql` — `hackathon_team_members`
  (`0014`) never had the `role` column `createTeam`, `listMembers`, and
  `transferCaptain` all already read/wrote/filtered on; every one of those
  queries would fail with "column role does not exist" against the real,
  applied schema. Real bug, not a new feature.
- Registered `0066_hackathon_chat.sql` and the new `0067` in
  `packages/db/src/index.ts`'s `MIGRATION_FILES` — `0066` had been applied
  and used in production code for a full day without ever being added to
  that registry.
- Added `GET events/:id/surveys` (`hackathon-event-service`) — no survey
  route was id-less; `/survey` had no way to find a survey without already
  knowing its id.
- Added `GET events/:id/my-team` (`hackathon-team-service`) — closes the gap
  where `ChatOverlay`'s Team tab was permanently disabled in the real venue.
- Added `GET events/:eventId/occupancy` (`venue-websocket-service`, real
  `@Controller`, not the previously-dead `@Post('engagement')` on the
  gateway class) — reads the gateway's own live roster.
- Fixed a real cross-event isolation bug in `venue-websocket-service`: its
  in-memory room state was keyed by plain room name, shared across any two
  events using the same room name (all of them, always) — now keyed by a
  composite `eventId::room` string everywhere (`rooms`, `pendingRemovals`,
  `activeMediaPairs`).
- Added server-side `SPECTATOR`-role rejection of `move`/`interact`/`chat`/
  `media-toggle` in `venue-websocket-service`, and a safe `spectate: true`
  downgrade path on `hackathon-event-service`'s venue-tokens endpoint (can
  only de-escalate a caller, never escalate — the opposite direction of the
  privilege-escalation bug already fixed there).
- Added `events/:id/sponsors`-backed sponsor collection to the Host Wizard;
  mentors deliberately excluded (real endpoint needs a `user_id`, not a
  free-text name — no picker UI exists to back that yet).

**Frontend — correctness fixes (not additions):**
- `hackathon_event_status` domain corrected everywhere it was checked
  (`Home/LiveEventsStrip.tsx`, `Home/StatsBand.tsx`,
  `app/hackathons/create/page.tsx`'s publish transition) — was
  `OPEN`/`JUDGING`/`CLOSED` (a stale `type_definition` seed), is really
  `DRAFT → REGISTRATION_OPEN → REGISTRATION_CLOSED → ACTIVE →
  SUBMISSIONS_CLOSED → JUDGING → COMPLETED`. The Host Wizard's publish step
  was silently failing before this fix (now also checked and surfaced on
  failure instead of redirecting as if it succeeded).
- `TeamDashboard/JoinRequests.tsx` and `TeamDashboard/MemberList.tsx`
  rewritten from reading `team.metadata?.join_requests` /
  `team.metadata?.members` (fields nothing ever writes — real join requests
  and membership live in their own tables) to the real
  `GET teams/:teamId/join-requests` / `GET teams/:teamId/members` endpoints.
  A captain previously had no way to see or act on a real pending join
  request through this UI at all.
- `Judging/Scorecard.tsx` rewritten from a hardcoded 5-criterion list to the
  event's real `GET events/:id/criteria` rubric — a host who configured
  custom judging criteria via the Host Wizard had every judge scoring
  against labels that didn't match what they'd set up.
- `EventLanding/Hero.tsx` and the `Event` type corrected —
  `event.metadata?.description` (never written) replaced with the real
  `challenge_brief` column, which `GET events/:id` already returns but the
  frontend type never declared.
- `shared/XpBar.tsx` (real fault-coverage data, not fabricated) wired into
  the Team Dashboard; it existed since the previous pass but was never
  rendered anywhere.
- Community Choice Voting (`hackathon_votes`, `0057`) wired into `/gallery`
  for the first time — the real backend (`POST voting`,
  `GET events/:id/votes`) had zero frontend anywhere referencing it.
- Room name-tag pills (`Avatar.tsx`) and the canvas zone-name plate
  (`VenueRenderer.tsx`) switched to fully-rounded pill shapes, matching a
  Gather.town reference; this also fixed a real hardcoded-color violation
  (`bg-black/70` Tailwind opacity black instead of a `--hq-*` token).

**Docs:**
- `docs/sitemap.md` corrected — it described a fictional
  `/hackathons/events/:id/...` route shape that was never real in either
  `apps/marketing` or `apps/web`; now lists the real marketing teaser (no
  sub-routes) and the real 13-route product structure separately.
- This file's own stale `hackathon_event_status` domain line corrected, two
  missing schema-table rows added (`hackathon_votes`,
  `gamification.venue_engagement`), and the applied-migrations header
  extended to include `0056` and `0067` (previously omitted despite being
  used throughout this document).

**Not done in this pass, flagged rather than skipped silently:** the
judging-pipeline curl/smoke verification that validated the pre-split
service could not be re-run — this session has no Docker/database access
(`docker ps` did not return). Re-run it before relying on any change in
this pass being live-verified end to end, not just type-checked and built.
`hackathon_submission_comments` (`0016`) still has no frontend UI. The
design doc's own §4.5 voting-window rule (opens after the submission
deadline, closes before awards) is not enforced by the real `castVote`
endpoint, and the new `/gallery` vote button does not fabricate that
window either — voting is real but always-open today.

## Changelog — 2026-09-01 (same day, follow-up) — real presence: wave + availability

Two items from a Gather.town reference review were first written off as
"needs backend support we don't have," then corrected on request — both are
genuinely buildable on the existing socket infrastructure with zero new
schema, same durability class as `avatarPosition`/`mediaEnabled` (in-memory,
per-session, never persisted):

- **Availability status (`ACTIVE`/`BUSY`/`AWAY`)** — `AvatarState` gained a
  `status` field (`venue-websocket-service`); a new `set-status` socket
  event lets a participant set their own (never another's), broadcast to
  the room the same way `position_update` already is. Frontend:
  `useVenue.ts` exposes `setAvailability`/`state.availability` (self) and
  `nearbyUsers[].availability`; `shared/AvailabilityToggle.tsx` (three color-
  coded pill buttons) is wired into `VenueRoom.tsx`'s header; `Avatar.tsx`
  shows a colored status dot on each nametag; `Minimap.tsx`'s dots are
  colored by the same real status instead of one fixed color.
- **Wave** — a real, ephemeral social nudge, the same socket-relay-only
  shape as proximity chat (no DB write, no persistence). New `wave` socket
  event on `venue-websocket-service`, delivered only if the target is still
  connected to the same event; blocked for `SPECTATOR` same as
  move/interact/chat. Frontend: `useVenue.ts` exposes `sendWave`/`waves`/
  `dismissWave`; clicking another avatar in the venue (`Avatar.tsx`'s new
  `onWave` prop, wired from `VenueRenderer.tsx`) sends one; `shared/
  WaveToast.tsx` renders the "X waved at you" toast, auto-clearing after 5s.

Both are real, both required matching backend changes before any UI could
honestly call them "built" — matching this document's own standard for
everything else in this pass.

## Asset Generation Standards for Buffr HQ (2026-09-01)

Written after a Gather.town reference review raised the question directly:
can visual assets be "harvested" from a competitor's product screenshots for
reuse here? **No — and this section exists to make that boundary explicit
and durable, not a one-off answer.** Those screenshots are Gather's own
copyrighted product UI and marketing photography, including photographs of
real, identifiable people in their video-call examples, and Gather's own
trademarked pixel-art assets. None of that gets traced, copied, cropped, or
otherwise reused as source material for anything in this codebase, ever —
regardless of how the request is framed ("inspiration," "reference,"
"repurposing"). What's legitimate, and what this codebase already did
deliberately before this note existed, is studying an *interaction
pattern* (a pill-shaped name tag, a status dot, a "wave" gesture) and
re-implementing it with wholly original art and this product's own palette
— "the shape of the interaction transfers, the brand doesn't" (see
`MediaPanel.tsx`'s own comment, written before this standard was, because
the practice already existed).

### The two allowed asset sources, in priority order

1. **In-house procedural generation** (`scripts/assets/
   generate-hackathon-sprites-inhouse.py`, Python + Pillow) — the default
   for anything character-, UI-, or venue-object-shaped. Every pixel is
   drawn from primitive shapes at a small base resolution and upscaled with
   nearest-neighbor resampling; nothing is traced, filtered, or generated
   from a reference image of any kind (not a competitor's product, not a
   stock photo, not a real person's likeness).
2. **Curated, properly-licensed third-party packs** (`scripts/assets/
   curate-craftpix-decorations.py` is the existing example) — only for
   decorative scenery (rocks, foliage, terrain props) where hand-drawing
   every variant has poor value for the time spent, and only after the
   pack's actual license terms are read and confirmed to allow commercial
   use without attribution (as craftpix.net's were, cited by name in this
   document's own history) — never assumed, never "probably fine."

Nothing gets sourced by scraping, screenshotting, or otherwise extracting
imagery from a live product, a competitor's marketing site, or any
photograph of a real person. If a desired look doesn't fit either path
above, that's a real, flagged gap — not a reason to reach for a third path.

### Technical conventions (pixel-art skill, applied 2026-09-01)

Established retroactively by auditing the existing generator against expert
pixel-art practice, then applied going forward:

- **16x16 base canvas, exactly 4x nearest-neighbor upscale to 64x64.**
  Integer scaling only — a non-integer scale factor smears pixels and
  breaks the "every pixel is a deliberate decision" property pixel art
  depends on. `Image.NEAREST`, never bilinear/bicubic resampling, at every
  step (generation and the app's own `image-rendering: pixelated` CSS,
  already applied everywhere a sprite renders).
- **No anti-aliasing, ever** — every pixel fully opaque or fully
  transparent. A soft/blurred edge on a 16x16 sprite reads as a rendering
  bug, not a style choice.
- **Selective outlining over flat "pillow shading."** A uniform dark
  outline on every edge (pillow shading) reads flat and puffy; light source
  is top-left throughout this venue's art, so lit edges (top, left) get a
  lighter outline tone and shadowed edges (bottom, right) get a darker one
  — see `gen_avatar_variant()` for the concrete implementation, added
  2026-09-01 to replace the original flat-filled `gen_avatar()`.
- **A real 2-step shade ramp per region, not one flat fill.** Each colored
  area (head, torso, etc.) gets a highlight sub-region toward the light
  source and a shadow sub-region away from it, both derived from the base
  color rather than picked independently, so ramps stay coherent instead of
  introducing unrelated hues.
- **8–16 colors per sprite, hard cap.** Every color used must trace back to
  a real `--hq-*` token in `apps/web/app/globals.css` (or a direct shade of
  one, per the ramp rule above) — never an arbitrary hex picked to "look
  nice" in isolation. This is what keeps sixty-plus generated sprites
  reading as one system instead of a pile of unrelated art.
- **Palette is the single source of truth in `globals.css`, kept in sync by
  hand.** The generator script's own palette constants (`VOID`, `INK`,
  `AMBER`, `SIGNAL_GREEN`, `EMBER`, ...) must match the real CSS custom
  properties at the top of that file. If a token value changes, the
  generator's constants must be updated in the same change, not
  independently or later.

### Naming and no-missing-texture-states

- Base object sprites: `{object-name}.png` (kebab-case), matching the
  literal string `VenueRenderer.tsx`'s `spriteForObject()` and
  `OBJECT_SPRITES` array already key off of. A sprite referenced in code
  with no corresponding file is a shipping defect, not a placeholder to
  fill in later — the standing binding rule ("any new interactive object
  must ship a sprite before it ships in code") applies to every future
  addition the same way it applied to the original twelve.
- Variant sprites (a palette or style variant of an existing sprite
  family): `{base-name}-{variant-id}.png`. The avatar variants added
  2026-09-01 follow this exactly: `avatar-{shirt-color}-{skin-tone-index}.png`
  (e.g. `avatar-amber-1.png`), registered in a single `AVATAR_VARIANTS`
  list (`apps/web/features/hackathon/utils/avatarVariants.ts`) that both the
  generator's dispatch table and the frontend picker read from, so the two
  never drift out of sync silently.
- Every new sprite family gets its own `gen_*()` function in
  `generate-hackathon-sprites-inhouse.py`, registered in that file's
  `ASSETS` dict under its exact output filename (no extension) so
  `python3 scripts/assets/generate-hackathon-sprites-inhouse.py <name>`
  regenerates just that one asset, and running the script with no
  arguments regenerates everything.

### What this closed

`Onboarding/AvatarCustomizer.tsx` was previously, deliberately, scoped down
to a display-name-only step because the only sprite that existed was one
flat-shaded `avatar.png` with nothing to pick between (see that file's own
prior comment). Eight original variants now exist
(`avatar-{amber,violet,green,ember}-{1,2}.png`, 4 accent colors x 2 skin
tones, each an original recolor of the same silhouette, never derived from
any reference image), and `AvatarCustomizer.tsx` is now a real visual
picker. There is still no backend field to sync a chosen variant to other
participants — `Avatar.tsx`'s `spriteUrl` prop is only ever set for "you"
(`VenueRoom.tsx` resolves it from `localStorage`, same durability class as
the display name); everyone else still renders the shared default sprite.
That remains a real, flagged gap, not silently papered over by the new
variants.

### Evaluated, not executed: syncing a chosen avatar variant to a real backend field

Per the same session's own punch-list ("evaluate against existing schema
conventions before writing it") — this is written as a design evaluation,
not shipped, because it's genuinely new schema (nothing participant-level
exists in this database at all today; `ParticipantForm.tsx`'s own comment
already establishes this), and the workspace's standing rule reserves core
schema decisions for a human or Fable, not the executing model.

**Where it would NOT fit:** `hackathon_team_members` (0014) is keyed on
`(team_id, user_id)` — but a participant reaches `AvatarCustomizer.tsx`
during registration, which can precede confirmed team membership (a sent
join request isn't accepted membership yet), and organizers/judges/mentors
never have a team row at all. A column there would be unset or meaningless
for exactly the cases most likely to want a saved preference.

**Smallest real fit, if this is ever scoped:** a new `hackathon_participant_prefs`
table, keyed on `(event_id, user_id)` rather than team — the first real
participant-level entity in this schema, following the same conventions
already used everywhere else in it (client-generated `VARCHAR(36)` id,
`org_id` tenancy column, no triggers, soft `deleted_at`, and `updated_at` +
real `UPDATE` is fine here — this is a mutable preference row like
`hackathon_events`, not an immutable log/ledger row):

```sql
CREATE TABLE hackathon_participant_prefs (
  id VARCHAR(36) PRIMARY KEY,
  org_id VARCHAR(36) NOT NULL,
  event_id VARCHAR(36) NOT NULL,
  user_id VARCHAR(36) NOT NULL,
  avatar_variant VARCHAR(20),
  display_label VARCHAR(40),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  UNIQUE (event_id, user_id)
);
```

This would also need a real owning service (none of the 4 hackathon
services currently owns anything participant-level — likely
`hackathon-event-service`, since it already owns event-scoped
announcements/surveys) and a `GET`/`PUT` pair the frontend swaps its
`localStorage` reads/writes for. Not a large feature, but a real one — a
deliberate decision to make explicitly the next time avatar/display-name
persistence actually needs to reach other participants, not something to
default into because the table shape above happens to be easy to write.

---

## Venue Sizing, Capacity & Zone Design Standards (2026-09-01)

Written after a real web-research pass, not from memory — every number below
is cited. Prompted by a direct question: "how big should our office space
be, how many people should it accommodate, what layouts/moods/zones/assets
does the research support." This section answers that with real numbers
applied against this venue's actual, current map files (read directly, not
assumed), and separates what was safe to fix immediately from what's a real
architectural decision that needs to be made deliberately, not improvised.

### The formula, and why it applies directly here

Gather.town's own published sizing guidance is unusually applicable because
this venue uses the *identical* tile model: 32x32px tiles (`TILE_SIZE = 32`
in `VenueRenderer.tsx`, matching Gather's own grid exactly), and their
guidance is: **plan for 20-40 tiles per expected concurrent occupant** —
fewer than 20 feels cramped, more than 40 feels empty and "people stop
bumping into each other naturally," which is the entire point of a spatial
venue over a video call. Gather's own worked example: a 200-person event
wants 4,000-8,000 total tiles. Their maximum supported map size is 100x100
tiles (3,200x3,200px). ([Sizes – Gather](https://support.gather.town/hc/en-us/articles/15910389699604-Sizes),
[Best Practices in Office Design – Gather](https://support.gather.town/hc/en-us/articles/15910372095508-Best-Practices-in-Office-Design))

As a cross-check against physical-office norms (less directly transferable,
but a useful sanity bound): commercial office design typically budgets
150-175 sq ft per employee including a share of common areas
([OfficeSpace floor plan guide](https://www.officespacesoftware.com/blog/modern-office-floor-plan/)),
and huddle-room-to-conference-room ratio guidance recommends roughly **5
small breakout spaces per 1 large meeting space**, the inverse of what most
real offices actually build
([Deskflex collaborative workspace guide](https://www.deskflex.com/blog/strengthening-productivity-with-collaborative-working-space)).

### Applied to Buffr HQ's real current maps

Every file in `apps/web/public/hackathon-venue-maps/` was read directly:
**all eleven rooms — `lobby`, `etosha-pan`, `dune-45`, `welwitschia`,
`brandberg`, `trans-kalahari`, `team-rooms`, and all 4 named team-room
instances — are the identical 40x30 = 1,200-tile map.** That number comes
from one hardcoded `WIDTH = 40; HEIGHT = 30` pair in
`scripts/assets/generate-venue-room-maps.mjs`, applied uniformly to every
room regardless of what it's for.

Applying the 20-40 tiles/person formula to 1,200 tiles: **comfortable
capacity ≈ 30 people, cramped-but-workable ≈ up to 60.** For the six shared
zones (lobby, common area, stage, mentor office, judges' room, sponsor
corridor), that's a reasonable range — it's the same math Gather would
recommend for a 30-60 person shared space, and matches the illustrative
sample event's "50 teams" scale without anyone needing to be in the same
shared room simultaneously. **This is now shown live** — `OrganizerConsole`'s
room occupancy panel computes and displays this real threshold
(`features/hackathon/utils/roomMaps.ts`'s `ROOM_CAPACITY`) against the real
live occupancy count, flagging any room over the cramped threshold.

**On `ROOM_CAPACITY` being one shared constant:** this was checked, not
assumed. Every file in `public/hackathon-venue-maps/` — all 6 shared zones,
the `team-rooms` hub, and all 4 named team-room instances — was read
directly, and every one is genuinely 40x30. So the shared constant is
mathematically correct for every room as it exists today, not a
simplification standing in for per-room data that would actually differ.
The caveat below is architectural (team rooms are undersized *against* this
formula), not a flaw in the formula or its application — worth keeping that
distinction precise, since "not yet per-room" and "currently wrong for some
rooms" would be two different problems, and only the first is true here.

### Two real gaps this research surfaced, not fabricated to justify the research

1. **(Fixed 2026-09-01) Team rooms were sized for 30-60 people but held 2-5.**
   The same 1,200-tile map used for the shared common area was also used for
   a single team's private room. Per Gather's own explicit warning, a space
   this oversized for its expected occupancy "will feel empty and make it
   really hard to bump into people" — replaced with a real 14x12=168-tile
   `team-room-template.json`, inside the 100-200-tile band this section
   itself recommended.
2. **(Fixed 2026-09-01) Only 4 named team-room instances existed
   (`team-room-{swakopmund,luderitz,tsumeb,omaruru}`) for a host-configurable
   `max_teams` that the Host Wizard lets any host set arbitrarily high** (the
   design doc's own illustrative sample event uses 50). Beyond the 4th
   registered team, there was no dedicated room at all, and none of the 4
   were actually access-controlled per team. Replaced with dynamic
   provisioning: any number of teams now each get a real, private room
   (`team-room:{team_id}`).

**Both are now fixed — see the "team-room dynamic provisioning" changelog
entry below.** This paragraph is kept as-written for the historical record
of the reasoning that led to the fix (one generic small-chamber template,
keyed dynamically per real `team_id`), which is exactly the direction that
shipped.

### Zone taxonomy — checked against the concentration/collaboration/community framework

Coworking design research consistently converges on three zone types a
space needs: **concentration** (quiet, low-distraction), **collaboration**
(meeting/team spaces), and **community** (informal social space)
([Spacebring coworking design guide](https://www.spacebring.com/blog/tips/coworking-space-design-guide),
[Archie coworking design guide](https://archieapp.co/blog/how-to-deisgn-your-coworking-space/)).
Mapped against Buffr HQ's real zones:

| Zone type | Buffr HQ room(s) | Covered? |
|---|---|---|
| Collaboration | `dune-45` (stage/ceremony), `welwitschia` (mentor 1:1), `team-rooms` (team work) | Yes |
| Community | `etosha-pan` (common area, explicitly documented as "informal conversation and cross-team demos") | Yes |
| Commercial/expo (not in the standard 3, but real for a hackathon) | `trans-kalahari` (sponsor booths) | Yes |
| **Concentration / quiet** | *(none)* | **No dedicated zone exists.** |

This is a real, flagged gap: nothing in the current zone set gives a
participant a quiet, low-stimulation space distinct from a team room (which
is social-collaborative by design, not silent). 2026 coworking design
guidance treats phone-booth/micro-pod-style quiet spaces as standard, not
optional, "especially in busy... spaces where privacy can be limited"
([Persybooths coworking ideas](https://www.persybooths.com/blog/best-coworking-ideas)).
Not built in this pass — noted as a real candidate for a future room
(a small, single-occupant "quiet corner" object/room, reusing the existing
sprite/map pipeline) rather than silently absent from this analysis.

### Mood, color, and zone identity — applied against real tokens

Color-psychology research is consistent on the basics: cooler, muted tones
read as calm/focused; warmer, saturated tones read as energetic/social;
darker environments read as serious/elevated, lighter as open/welcoming
([Kansas City Office Design, color psychology](https://www.kansascityofficedesign.com/blogs/news/office-color-psychology);
[RMCAD, interior design and mood](https://www.rmcad.edu/blog/the-psychology-of-space-how-interior-design-affects-mood-and-productivity/)).
Buffr HQ's zones already land on a coherent mapping to the real `--hq-*`
tokens without needing new colors invented — recorded here so it's a
documented intent rather than an accident:

| Zone | Real token(s) already used | Intended mood |
|---|---|---|
| `lobby` | Sand floor-tile, neutral `--hq-ink` | Welcoming, neutral — first impression |
| `etosha-pan` | Same sand palette, open common area | Social, low-stakes, informal |
| `dune-45` | `--hq-amber` spotlight/stage sprite | Energetic, ceremonial — leaderboard reveals, awards |
| `welwitschia` | Muted, mentor-desk browns | Calm, 1:1, unhurried |
| `brandberg` | `--hq-ember` (restricted-surface semantic, already used for judging/portal denials) | Serious, high-stakes, deliberately less inviting |
| `trans-kalahari` | `--hq-amber` sponsor banners | Commercial, expo-hall energy |

This table is descriptive of what's already real (no new sprites or map
edits required to achieve it) — it exists so a future zone addition has a
documented mood/palette convention to extend rather than guessing.

### Standing rule for any new room or zone added after this document

- Target **20-40 tiles per expected concurrent occupant** for that room's
  real purpose (a 2-5 person space and a 30-60 person shared space are not
  the same map size — this was the core mistake this section found).
- Assign the new zone to one of concentration / collaboration / community
  (or the hackathon-specific commercial/expo case) explicitly, and pick its
  palette from existing `--hq-*` tokens per the mood mapping above, not an
  arbitrary new color.
- Every new interactive object still needs a real sprite before it ships in
  code (existing binding rule, cross-referenced from "Asset Generation
  Standards for Buffr HQ" above) — this section is about the room's size
  and identity, not a replacement for that rule.

## Changelog — 2026-09-01 (same day, punch-list execution)

A prioritized punch-list was written against everything this document had
flagged-but-not-fixed, sequenced by risk/value. Docker/DB access was
confirmed unavailable in this session (`docker ps` hangs, no daemon
reachable) — the two items needing it (re-running the pre-split curl/smoke
sequence; confirming `0066`/`0067` are applied to a running database, not
just registered) are the real handoff for whenever that access exists.
Everything else was executed:

- **Submission comments UI** — `TeamDashboard/SubmissionComments.tsx`, wired
  into both the submission workspace and the judge scoring view. Real
  endpoints (`POST`/`GET submissions/:id/comments`, `0016`) had zero
  frontend anywhere before this.
- **Community Choice Voting window enforced server-side** —
  `hackathon-judging-service`'s `castVote` was always-open; now gates on the
  real `hackathon_event_status` domain (`SUBMISSIONS_CLOSED`/`JUDGING` only),
  since no real submission-deadline or awards-ceremony timestamp column
  exists anywhere to gate on more precisely than that.
- **Mentor DM picker** — `Venue/MentorPicker.tsx` + a new `useMentors` hook
  against the real `GET events/:id/mentors` (0016). Closes the gap where
  `ChatOverlay`'s Mentor DM tab was permanently disabled with no way to
  choose a peer.
- **A real prerequisite bug found while scoping the quiet zone**: the
  frontend's `isWalkable()` and `VenueRenderer`/`Minimap` canvas sizing
  hardcoded `MAP_WIDTH`/`MAP_HEIGHT` (40x30) regardless of a loaded map's
  own real dimensions, while `venue-websocket-service`'s server-side
  `isWalkable()` already correctly read `mapData.width`/`mapData.height`.
  Invisible until now because every room shipped so far happened to be
  40x30 — a differently-sized room would have computed wall lookups against
  the wrong row width entirely, not merely clipped at the wrong edge.
  Fixed in `roomMaps.ts`, `VenueRenderer.tsx`, and `Minimap.tsx` before
  building anything smaller.
- **Quiet Corner** — a real, correctly-sized 8x5=40-tile single-occupant
  concentration zone (`quiet-corner.json`), closing the zone-taxonomy gap
  this document's own Venue Sizing section named. Hand-authored directly
  rather than via `scripts/assets/generate-venue-room-maps.mjs` — that
  generator's source was found to have drifted from the real on-disk maps
  (it has no knowledge of the `deco-*` decoration objects already placed in
  `lobby`/`etosha-pan`/`brandberg`/`trans-kalahari`), so running it would
  have silently deleted them. Reached via one new portal object added
  directly to `lobby.json`'s existing, already-carved doorway gap at
  `x=19-20,y=29` — zero risk to existing floor/wall data. `ROOM_CAPACITY`
  was generalized into a real per-room `capacityForRoom()` lookup at the
  same time, now that a second real room size existed to look up; team
  rooms are deliberately excluded from it (they're still literally 1200
  tiles, so per-room math would just reproduce the same misleading number —
  the fix there is resizing the template, not this lookup).
- **Verified, not re-fixed** (confirmed already correct by reading the real
  files, not memory): decoration placement in all 4 named zones (P3.8 — the
  "still in progress" note was stale and corrected), the RegLens booth link
  chain end to end (P4.11), and that `ROOM_CAPACITY` being one shared
  constant is accurate for every room today, not a simplification (all 4
  team-room instances plus the hub really are 40x30).
- **`docs/service-boundaries.md`** — the stale "no websocket/event-bus
  pattern exists" sentence corrected (one-line fix, previously left
  out-of-scope).
- **Avatar-variant backend sync** — evaluated, not executed (see above):
  genuinely new schema (no participant-level entity exists in this database
  today), so it's written up as a real design sketch rather than shipped
  unilaterally.
- **Team-room dynamic per-`team_id` provisioning — since shipped.** This was
  originally scoped as its own session; the user explicitly reversed that
  ("we don't wish to defer") in the same working period, so it was executed
  for real rather than left as a written recommendation. See the changelog
  below for what was actually built.

## Changelog — 2026-09-02, team-room dynamic per-team provisioning (shipped, not deferred)

The prior punch-list entry above scoped this as its own future session; the
user explicitly reversed that mid-session ("but we don't wish to defer"), so
it was built end-to-end instead:

- **`0068_hackathon_venue_tokens_team_id.sql`** — `hackathon_venue_tokens`
  gets a `team_id VARCHAR(36)` column, registered in
  `packages/db/src/index.ts`'s `MIGRATION_FILES`.
- **`hackathon-event-service`** — `POST events/:id/venue-tokens` now resolves
  the caller's real team via the existing `GET events/:id/my-team` endpoint
  and stores/returns `team_id` on the token; `GET venue-tokens/verify`
  returns it too. Never client-asserted — always server-derived from the
  authenticated caller, same trust model as `role`.
- **`apps/venue-websocket-service/src/main.ts`** — new `TEAM_ROOM_SENTINEL`
  (`'team-room'`) the client requests generically; `handleJoin` resolves it
  to `team-room:{team_id}` using the verified token's own `teamId`, never a
  client-suppliable value, so there is no way for one team to be routed into
  another's room. Returns `no_team_assigned` if the caller has no team.
  `mapDataFor()` routes any `team-room:` key to one shared template map
  (`TEAM_ROOM_TEMPLATE`). No separate `changeRoom` socket event exists — the
  frontend's portal-triggered room changes re-emit the same `join` handler,
  so this transparently covers both initial entry and later re-entry.
- **`team-room-template.json`** (new, hand-authored — not via the drifted
  `generate-venue-room-maps.mjs`, same reasoning as `quiet-corner.json`) —
  14x12=168 tiles, placed in both `apps/web/public/hackathon-venue-maps/`
  and `apps/venue-websocket-service/src/maps/`.
- **`lobby.json`** (both copies) — the old "Portal — Team Rooms" object
  (`target_room: "team-rooms"`, the old shared hub) retargeted to
  `target_room: "team-room"` (the new sentinel), renamed "Portal — Your Team
  Room". The old `team-rooms` hub and all 4 named `team-room-*.json` files
  are now orphaned (no portal points to them) — left on disk rather than
  deleted, since nothing requires removing them and they cost nothing idle.
- **`features/hackathon/utils/roomMaps.ts`** — added `isTeamRoomKey()`,
  `mapUrlForRoom()`, `zoneLabelForRoom()` so the one shared template
  resolves correctly for any per-team key without a per-team entry in the
  static `ROOM_MAP_URLS`/`ZONE_LABELS` lookup tables. `capacityForRoom()`
  now gives team rooms real per-room math (168 tiles) instead of excluding
  them.
- **`Venue/VenueRoom.tsx`** — added a client-side pre-check (mirroring the
  existing `role_required` portal-denial pattern) so a teamless user gets a
  friendly "Join a team to get your own team room" message instead of the
  whole socket connection dropping into an error state on `no_team_assigned`.
- **`Organizer/OrganizerConsole.tsx`** — `isTeamRoom` check fixed from the
  stale `r.room.startsWith('team-room-')` (dash, matched only the old fixed
  names) to `isTeamRoomKey()` (colon-prefixed, matches the real dynamic
  key) — this would otherwise have silently stopped labeling/flagging team
  rooms correctly the moment this feature shipped. The over-capacity flag
  now applies to team rooms too, since their capacity math is real now.
- **`TeamDashboard/RoomDecoratePanel.tsx`** and
  **`app/hackathons/[slug]/team/[teamId]/page.tsx`** — the old
  `placeholderRoomFor(teamId)` hash function (picking one of 4 fixed names
  for display purposes only, since there was no real per-team room to show)
  is deleted; the page now passes the team's real room key
  (`team-room:${teamId}`) directly.
- Typechecked clean across `apps/web`, `apps/venue-websocket-service`,
  `apps/hackathon-event-service`, and `packages/db`.
- **Not verified in this session** (same Docker/DB constraint as the prior
  punch-list entry): applying `0068` to a running database, and an
  end-to-end live-socket smoke test of two team members landing in the same
  private room while a third team is excluded. Flagged, not silently assumed
  to work.

---

## Schema (applied: `0008`, `0012`–`0014`, `0016`, `0056`–`0057`, `0062`–`0068`)

| Table | Purpose | Owning service |
|---|---|---|
| `hackathon_events` | `org_id`-owned event: slug, title, brief, status, dates, `max_teams` | `hackathon-event-service` |
| `hackathon_event_status_log` | immutable status transitions | `hackathon-event-service` |
| `hackathon_event_announcements` | organizer-authored, event-wide | `hackathon-event-service` |
| `hackathon_event_surveys` / `hackathon_event_survey_status_log` / `hackathon_survey_responses` | post-event feedback surveys | `hackathon-event-service` |
| `hackathon_teams` | team registration under an event | `hackathon-team-service` |
| `hackathon_team_members` | team membership junction (conflict-of-interest checks) | `hackathon-team-service` |
| `hackathon_team_join_requests` | a user asks to join an existing team | `hackathon-team-service` |
| `hackathon_mentors` | host-appointed mentors per event | `hackathon-team-service` |
| `hackathon_mentor_queue_entries` / `hackathon_mentor_queue_status_log` | live mentor office-hours queue (`0064`) — `QUEUED → IN_PROGRESS → DONE`/`CANCELLED` | `hackathon-team-service` |
| `hackathon_chat_channels` / `hackathon_chat_messages` | three-tier real-time chat (`0066`) — `TEAM`/`MENTOR_DM` channels persist, room ("nearby") chat is ephemeral, socket-relay only, no DB write. **Fully shipped as of 2026-09-01 — server handler, hooks, and UI all real, see the out-of-scope section below for the one remaining gap.** | `hackathon-team-service` |
| `hackathon_submissions` | one entry per team (`UNIQUE (event_id, team_id)` — a second submit updates the same row, never creates a second) | `hackathon-submission-service` |
| `hackathon_submission_comments` | asynchronous discussion thread per submission | `hackathon-submission-service` |
| `hackathon_scorecards` | judge score per submission per round (`round`, `criteria_id`, `notes` columns) | `hackathon-judging-service` |
| `hackathon_judges` | host-appointed judges per event (`UNIQUE (event_id, user_id)`) | `hackathon-judging-service` |
| `hackathon_judging_criteria` | per-event rubric: `name`, `weight_pct`, `sort_order` — host-defined, not a global kernel rubric | `hackathon-judging-service` |
| `hackathon_submission_outcomes` | `WINNER`/`RUNNER_UP`/`NO_AWARD` per submission, `grants_sandbox_access BOOLEAN` | `hackathon-judging-service` |
| `gamification.hackathon_team_fault_coverage` / `gamification.hackathon_badges` | real (`0063`) team-level `FAULT_COVERAGE_{BRONZE,SILVER,GOLD}` badges at 1/3/5 distinct fault-scenario behaviors passed — event-driven off `bank-simulator-service`'s `hackathon.fault_scenario.fired` Redis pub/sub event, application code not a trigger. **Distinct from, and not to be confused with, Buffr Sandbox's separate Evaluation Workspace `gamification.coverage_grid`/`badges_earned` (§7.1), which uses different thresholds and a different key (`workspace_id`, not `team_id`).** | `hackathon-team-service` |
| `hackathon_votes` | Community Choice Voting (`0057`) — one vote per `(submission_id, voter_id)`, own-team voting blocked in app code (`isTeamMember` check). Real backend, confirmed wired to a real `/gallery` vote button as of this reconciliation pass — previously had zero frontend anywhere. | `hackathon-judging-service` |
| `gamification.venue_engagement` | Append-only join/interact/chat log (`0056`), written by `venue-websocket-service`'s `persistEngagement()`. Real organizer occupancy now reads live in-memory room state directly (see Schema Reconciliation §2), not this log — this table is an engagement history, not the live-occupancy source. | `venue-websocket-service` (writer) |

`hackathon_event_status` domain (corrected — see Schema Reconciliation §1 above; the line this replaces stated the stale `type_definition` seed values, not what the code actually enforces): `DRAFT → REGISTRATION_OPEN → REGISTRATION_CLOSED → ACTIVE → SUBMISSIONS_CLOSED → JUDGING → COMPLETED`.
`submission_status` domain: `DRAFT → SUBMITTED → SCREENING → TECHNICAL_REVIEW → FINAL_REVIEW → SCORED`.
`hackathon_judging_round` domain: `SCREENING → TECHNICAL → FINAL`.
`hackathon_join_request_status`: `PENDING → ACCEPTED`/`DECLINED`.
`hackathon_survey_status`: `DRAFT → OPEN → CLOSED`.
`hackathon_chat_channel_type`: `TEAM` / `MENTOR_DM` (`0066`).

**Recording an outcome's `grants_sandbox_access = TRUE` is documentation only** — the actual grant is still a separate, explicit call into `sandbox-lifecycle-service` (`POST /applications`), never auto-triggered from the outcome record. This matches the "no automatic irreversible action" rule already in force elsewhere in this codebase — exit certificates never auto-issue a licence, and a hackathon win never auto-issues sandbox access either.

**Conflict-of-interest** (a judge scoring their own team's submission) is app logic in `hackathon-judging-service`: it calls `hackathon-team-service`'s `GET /teams/:teamId/members/:userId` and rejects the scorecard write if the judge is a member of the submitting team. Before the split this was a single local SQL join against `hackathon_team_members`; the rule itself didn't change, only where the check runs.

---

## What is deliberately out of scope for the kernel

- **Ecosystem-partner attribution** (a `partner_slug`-style column, external convening orgs) — not part of the schema until Buffr HQ actually has a named partner programme; don't hardcode any specific institution's name into the kernel.
- **`host_org_slug` / `rail_pack` enum columns** — unnecessary. `org_id` + `organization_type` (`HOST_BANK`/`FINTECH`/`REGULATOR`/`VENDOR`/`PLATFORM_OPERATOR`) already fully covers "who is hosting this event and what kind of org are they" with zero extra columns.
- **Commercial SKU pricing** — a business-model decision, not a schema or service concern; a paid-hosting tier (if ever needed) is a `marketplace-service` billing concept, not part of the hackathon schema itself.
- ~~**Real-time chat/messaging** — no websocket/event-bus pattern exists anywhere in this codebase~~ **Fully shipped as of 2026-09-01.** Schema in `0066_hackathon_chat.sql` (`hackathon_chat_channels` + `hackathon_chat_messages`, `type_definition` domain `hackathon_chat_channel_type`: `TEAM`, `MENTOR_DM`). Real server handler: `venue-websocket-service`'s `handleTeamChatSend` (lazily creates the channel, persists the message, relays to recipients across whichever room they're currently in — team/mentor chat isn't room-scoped like proximity chat is) plus a `ChatController` with real history/channel-lookup REST endpoints. Real client: `useVenue.ts`'s `sendTeamChat`/`teamChatMessages`, and `ChatOverlay.tsx`'s three real tabs (Nearby/Team/Mentor — Team and Mentor gracefully disable until a real team-id/mentor-peer-id is threaded into `VenueView`, a real, flagged remaining gap, not hidden). Room ("nearby") chat stays ephemeral as before, unchanged. `hackathon_submission_comments` still covers asynchronous (non-real-time) discussion, unchanged.
- ~~**Cross-team submission visibility** ("diversity of thinking" sharing) — needs an explicit visibility-policy decision~~ **Already resolved, real and shipped — this note was stale.** `hackathon-submission-service` has a real `GET /events/:id/submissions/public` endpoint (`apps/hackathon-submission-service/src/main.ts`): every submission past `DRAFT` status is visible to everyone, narrowed to `title` + `description` only (no `demo_url`/`repository_url`/full payload, no scores) — enough for inspiration-browsing without exposing a team's working links or judging state to competitors. **No opt-in, no per-team toggle** — that was a real alternative design considered on 2026-09-01 (an opt-in `visibility` column, migration `0067`) and explicitly rejected in favor of keeping the already-shipped show-all-non-draft policy; `0067` was written, found to conflict with this real endpoint, and deleted rather than shipping two contradictory visibility systems. If this policy is ever revisited, that's a deliberate product decision to re-open, not something to silently redo.

---

## Implementation — 4 services, real DB queries throughout

### `hackathon-event-service` (3011) — `apps/hackathon-event-service/src/main.ts`
`GET/POST /events`, `GET /events/:id` (base event fields only — no longer aggregates criteria/judges/team-count; a client wanting that view now calls the other 3 services directly), `POST /events/:id/transition` (`DRAFT → OPEN → JUDGING → CLOSED`), `POST/GET /events/:id/announcements`, `POST /events/:id/surveys`, `POST /surveys/:id/transition` (`DRAFT → OPEN → CLOSED`), `POST/GET /surveys/:id/responses` (upsert per respondent).

### `hackathon-team-service` (3018) — `apps/hackathon-team-service/src/main.ts`
`GET/POST /events/:id/teams` (creation calls `hackathon-event-service` over HTTP for the event's `org_id`), `GET /teams/:teamId/members`, `GET /teams/:teamId/members/:userId` (boolean membership check — used by `hackathon-judging-service`), `POST /teams/:teamId/join-requests`, `GET /teams/:teamId/join-requests`, `POST /join-requests/:id/decide` (accept auto-inserts into `hackathon_team_members`), `POST/GET /events/:id/mentors` (assigner-membership check via `identity-service`).

### `hackathon-submission-service` (3019) — `apps/hackathon-submission-service/src/main.ts`
`PUT /events/:id/teams/:teamId/submission` (upsert — a second submit updates the same row via the `0008` unique constraint, never creates a second; calls `hackathon-event-service` for `org_id`), `GET /events/:id/submissions`, `GET /submissions/:id` (used by `hackathon-judging-service` — returns `org_id`/`team_id`/`title`), `POST /submissions/:id/screen` (checks `payload.demo_url`, `payload.repository_url`, and a ≥50-character `payload.description`), `POST /submissions/:id/status` (used by `hackathon-judging-service` to set `SCORED` after an outcome), `POST/GET /submissions/:id/comments`.

### `hackathon-judging-service` (3020) — `apps/hackathon-judging-service/src/main.ts`
`POST/GET /events/:id/criteria`, `POST/GET /events/:id/judges` (assigner-membership check via `identity-service`), `POST /submissions/:id/scorecards` (conflict-of-interest check via `hackathon-team-service`), `GET /submissions/:id/feedback` (full transparency), `GET /events/:id/leaderboard` (fan-out to submission-service + team-service, merged with a local `hackathon_scorecards` average per submission — see `docs/service-boundaries.md` for why this is genuinely more code/latency than the pre-split single-query version), `POST /submissions/:id/outcomes` (`grants_sandbox_access = TRUE` is still documentation only — no code path auto-creates a `sandbox_applications` row from it; also calls `hackathon-submission-service`'s `POST /submissions/:id/status` to mark `SCORED`).

---

## Collaboration layer (`0016_hackathon_collaboration.sql`)

Closes the gap tracked in `docs/prd.md` gap #4 and `docs/open-questions.md` F44–51 — the judging pipeline above answers "does this event score submissions correctly," not "does this foster an ecosystem between teams, observers, mentors." This adds the achievable subset of that without inventing new infrastructure — owned across `hackathon-event-service` (announcements, surveys) and `hackathon-team-service` (join-requests, mentors), with comments on `hackathon-submission-service`:

| Table | Purpose | Owning service |
|---|---|---|
See the `Schema (applied: ...)` table above for the full row-level detail on
`hackathon_team_join_requests`, `hackathon_mentors`, `hackathon_submission_comments`,
`hackathon_event_announcements`, and `hackathon_event_surveys` (+ status log +
responses) — not repeated here to avoid a second, driftable copy of the same rows.

Both items this section previously listed as "deliberately not built" —
real-time chat/messaging and cross-team submission visibility — have since
shipped; see "What is deliberately out of scope for the kernel" above for the
current, corrected status of each.
