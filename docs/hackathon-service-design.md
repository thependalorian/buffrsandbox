# Hackathon Services — Phase 3 Design

## Platform canon (self-contained)

Hackathons run on Buffr Sandbox — shared digital infrastructure for banks, fintechs, and
**BoN / NAMFISA / CRAN**. Supervisors have process only today; the platform ships **now**
(no CRAN ICT-policy wait gate). Outcomes and learning exports may be visible to
assigned supervisors when a cohort is tied to a sandbox track — same
`application_regulators` model (default BoN+NAMFISA; CRAN via `0021` + postal/USSD/ICT /
MoU sludge: BoN↔CRAN 6 Dec 2024, NAMFISA↔CRAN 27 Nov 2023). Exit / awards never imply
a licence.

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

---

## 1. Any organization can host — this is the baseline, not an extension

Hackathon hosts include host banks and the platform operator. Outcomes and learning
exports may be visible to assigned supervisors (BoN / NAMFISA / CRAN) when a cohort is
tied to a sandbox track — same multi-supervisor model as the rest of the platform; no
separate CRAN wait gate.

`hackathon_events.org_id` has been a `NOT NULL` tenancy column from the first migration
(Wiebe rule, `docs/schema.md` §3). With five real `HOST_BANK` organizations now seeded
(0012), **any of them — or a future `FINTECH`/`VENDOR`/`REGULATOR` org — can already own
a hackathon event with zero schema change.** Judge assignment authorization is a
permission check against `organization_members` for that event's `org_id`, not a
hardcoded `REGULATOR`-role check — `hackathon-judging-service` and
`hackathon-team-service` (for mentors) both make this check via an HTTP call to
`identity-service`'s `GET /orgs/:id`, checking the returned `members` array.
`PLATFORM_ADMIN`/`REGULATOR` users retain cross-tenant read access for the Observation
Deck regardless of event ownership.

This is why the judging model below is multi-round with host-appointed judges from the
start, not a single-round scorecard promoted later: a design that only worked for one
tenant would have been wrong the moment a second host bank organization existed, and
five now exist.

---

## 2. Schema (applied: `0008`, `0012`–`0014`, `0016`)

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
| `hackathon_submissions` | one entry per team (`UNIQUE (event_id, team_id)` — a second submit updates the same row, never creates a second) | `hackathon-submission-service` |
| `hackathon_submission_comments` | asynchronous discussion thread per submission | `hackathon-submission-service` |
| `hackathon_scorecards` | judge score per submission per round (`round`, `criteria_id`, `notes` columns) | `hackathon-judging-service` |
| `hackathon_judges` | host-appointed judges per event (`UNIQUE (event_id, user_id)`) | `hackathon-judging-service` |
| `hackathon_judging_criteria` | per-event rubric: `name`, `weight_pct`, `sort_order` — host-defined, not a global kernel rubric | `hackathon-judging-service` |
| `hackathon_submission_outcomes` | `WINNER`/`RUNNER_UP`/`NO_AWARD` per submission, `grants_sandbox_access BOOLEAN` | `hackathon-judging-service` |

`hackathon_event_status` domain: `DRAFT → OPEN → JUDGING → CLOSED`.
`submission_status` domain: `DRAFT → SUBMITTED → SCREENING → TECHNICAL_REVIEW →
FINAL_REVIEW → SCORED`.
`hackathon_judging_round` domain: `SCREENING → TECHNICAL → FINAL`.
`hackathon_join_request_status`: `PENDING → ACCEPTED`/`DECLINED`.
`hackathon_survey_status`: `DRAFT → OPEN → CLOSED`.

**Recording an outcome's `grants_sandbox_access = TRUE` is documentation only** — the
actual grant is still a separate, explicit call into `sandbox-lifecycle-service`
(`POST /applications`), never auto-triggered from the outcome record. This matches the
"no automatic irreversible action" rule already in force elsewhere in this codebase —
exit certificates never auto-issue a licence, and a hackathon win never auto-issues
sandbox access either.

**Conflict-of-interest** (a judge scoring their own team's submission) is app logic in
`hackathon-judging-service`: it calls `hackathon-team-service`'s
`GET /teams/:teamId/members/:userId` and rejects the scorecard write if the judge is a
member of the submitting team. Before the split this was a single local SQL join
against `hackathon_team_members`; the rule itself didn't change, only where the check
runs.

---

## 3. What is deliberately out of scope for the kernel

- **Ecosystem-partner attribution** (a `partner_slug`-style column, external convening
  orgs) — not part of the schema until Buffr Sandbox actually has a named partner
  programme; don't hardcode any specific institution's name into the kernel.
- **`host_org_slug` / `rail_pack` enum columns** — unnecessary. `org_id` +
  `organization_type` (`HOST_BANK`/`FINTECH`/`REGULATOR`/`VENDOR`/`PLATFORM_OPERATOR`)
  already fully covers "who is hosting this event and what kind of org are they" with
  zero extra columns.
- **Commercial SKU pricing** — a business-model decision, not a schema or service
  concern; a paid-hosting tier (if ever needed) is a `marketplace-service` billing
  concept, not part of the hackathon schema itself.
- **Real-time chat/messaging** — no websocket/event-bus pattern exists anywhere in this
  codebase; `hackathon_submission_comments` covers asynchronous discussion instead. See
  §5.
- **Cross-team submission visibility** ("diversity of thinking" sharing) — today a
  submission is only visible to its own team plus judges/mentors/organizers; making it
  more broadly visible needs an explicit visibility-policy decision, not just an
  endpoint.

---

## 4. Implementation — 4 services, real DB queries throughout

### `hackathon-event-service` (3011) — `apps/hackathon-event-service/src/main.ts`
`GET/POST /events`, `GET /events/:id` (base event fields only — no longer aggregates
criteria/judges/team-count; a client wanting that view now calls the other 3 services
directly), `POST /events/:id/transition` (`DRAFT → OPEN → JUDGING → CLOSED`),
`POST/GET /events/:id/announcements`, `POST /events/:id/surveys`,
`POST /surveys/:id/transition` (`DRAFT → OPEN → CLOSED`),
`POST/GET /surveys/:id/responses` (upsert per respondent).

### `hackathon-team-service` (3018) — `apps/hackathon-team-service/src/main.ts`
`GET/POST /events/:id/teams` (creation calls `hackathon-event-service` over HTTP for
the event's `org_id`), `GET /teams/:teamId/members`, `GET /teams/:teamId/members/:userId`
(boolean membership check — used by `hackathon-judging-service`),
`POST /teams/:teamId/join-requests`, `GET /teams/:teamId/join-requests`,
`POST /join-requests/:id/decide` (accept auto-inserts into `hackathon_team_members`),
`POST/GET /events/:id/mentors` (assigner-membership check via `identity-service`).

### `hackathon-submission-service` (3019) — `apps/hackathon-submission-service/src/main.ts`
`PUT /events/:id/teams/:teamId/submission` (upsert — a second submit updates the same
row via the `0008` unique constraint, never creates a second; calls
`hackathon-event-service` for `org_id`), `GET /events/:id/submissions`,
`GET /submissions/:id` (used by `hackathon-judging-service` — returns `org_id`/`team_id`/
`title`), `POST /submissions/:id/screen` (checks `payload.demo_url`,
`payload.repository_url`, and a ≥50-character `payload.description`),
`POST /submissions/:id/status` (used by `hackathon-judging-service` to set `SCORED`
after an outcome), `POST/GET /submissions/:id/comments`.

### `hackathon-judging-service` (3020) — `apps/hackathon-judging-service/src/main.ts`
`POST/GET /events/:id/criteria`, `POST/GET /events/:id/judges` (assigner-membership
check via `identity-service`), `POST /submissions/:id/scorecards` (conflict-of-interest
check via `hackathon-team-service`), `GET /submissions/:id/feedback` (full
transparency), `GET /events/:id/leaderboard` (fan-out to submission-service +
team-service, merged with a local `hackathon_scorecards` average per submission — see
`docs/service-boundaries.md` for why this is genuinely more code/latency than the
pre-split single-query version), `POST /submissions/:id/outcomes`
(`grants_sandbox_access = TRUE` is still documentation only — no code path
auto-creates a `sandbox_applications` row from it; also calls
`hackathon-submission-service`'s `POST /submissions/:id/status` to mark `SCORED`).

---

## 5. Collaboration layer (`0016_hackathon_collaboration.sql`)

Closes the gap tracked in `docs/prd.md` gap #4 and `docs/open-questions.md` F44–51 — the
judging pipeline above answers "does this event score submissions correctly," not
"does this foster an ecosystem between teams, observers, mentors." This adds the
achievable subset of that without inventing new infrastructure — owned across
`hackathon-event-service` (announcements, surveys) and `hackathon-team-service`
(join-requests, mentors), with comments on `hackathon-submission-service`:

| Table | Purpose | Owning service |
|---|---|---|
| `hackathon_team_join_requests` | a user asks to join an existing team | `hackathon-team-service` |
| `hackathon_mentors` | host-appointed mentors per event, same authorization shape as `hackathon_judges` | `hackathon-team-service` |
| `hackathon_submission_comments` | asynchronous discussion thread per submission | `hackathon-submission-service` |
| `hackathon_event_announcements` | organizer-authored, event-wide | `hackathon-event-service` |
| `hackathon_event_surveys` + `hackathon_event_survey_status_log` + `hackathon_survey_responses` | post-event evaluation/feedback surveys, `DRAFT→OPEN→CLOSED`, one response per respondent (upsert) | `hackathon-event-service` |

**Deliberately not built:** real-time chat/messaging between team members, mentors, and
observers — no websocket gateway or event-bus pattern anywhere in this stack; adding one
just for hackathon chat would be a new infrastructure decision, not a natural extension
of the REST pattern used everywhere else. Also not built: cross-team submission
visibility (§3).
