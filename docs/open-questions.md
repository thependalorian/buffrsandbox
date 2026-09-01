# Buffr Sandbox — open-questions backlog (2026-08-27)

160 gap/journey questions, authored by the user as an audit pass over the platform's
current state. Organized in two parts: Part 1 (A–X, 100 questions) targets specific
component/service gaps; Part 2 (P–X, 60 questions) walks each persona's journey
start-to-finish and interrogates the handoffs *between* services. Not all 100+60 need one
owner — this is a backlog to work through, not a sprint plan. Where this session's work
already answers or partially answers a question, that's noted inline; everything else is
open as written.

## Platform canon (self-contained)

Namibia supervisors are **BoN, NAMFISA, and CRAN**. None runs digital sandbox
infrastructure today (synthetic data, mock ASPSP/OB, Deck, workspaces) — process only
(BoN FinTech Innovations / PSDs; NAMFISA seven-stage NBFI; CRAN ICT sandbox *planned*
under ISBP 2026–2030 / Communications Act 8 of 2009). Buffr is the shared technical
layer; default dual = BoN + NAMFISA; CRAN joins on postal / USSD / ICT / MoU-sludge
rails (BoN↔CRAN MoU 6 Dec 2024; NAMFISA↔CRAN MoU 27 Nov 2023); seed `0021`. Exit never
auto-licences. **Build now** — do not treat CRAN’s planned ICT sandbox or BoN/NAMFISA
process maturity as a wait gate. Questions below that historically said “BoN/NAMFISA”
only should be read as **BoN / NAMFISA / CRAN** unless a question is specifically about
one supervisor’s published process (e.g. NAMFISA seven-stage microlending).

**Unbundle / decouple (standing):** Prefer splitting domains over growing a catch-all
service. Executed: hackathon ×4; open banking → consent + AIS + PIS + CoF + CoP;
NPS FMI → Namclear + NISS + IPS + SADC-RTGS; masterclass rails → card / emoney /
channel / economics / nps-roadmap / ledger / risk / dispute / policy (see `docs/nps-fmi.md` B1–B12).
One writer per table family; HTTP across boundaries; additive SQL. Canon:
`docs/service-boundaries.md`, `docs/nps-fmi.md`.

**Security (2026-08-28 audit + harden):** Gateway binds `x-org-id` from verified session
memberships when Bearer is present (client org spoof ignored unless it is a membership).
`packages/auth` (`resolveTenantContext`, `createTenantMiddleware`) on money-path and
org-scoped services (ledger, card, emoney, channel, risk, dispute, policy, nps-roadmap,
economics, pis, ais, cof, cop, open-banking, bank-simulator, sandbox-lifecycle,
namibia-qr, namclear, niss, ips, sadc-rtgs, regulator-workflow, synthetic-data,
marketplace, workspace). Escape hatch `SANDBOX_ALLOW_HEADER_TRUST` (default true) for
local curl. Set to `false` to require Bearer. Treat as **sandbox-tier**, not production
multi-tenant hard isolation. B9 (`economics-service` / PSD-10 Gazette 8816) is **wired**.
Fail-closed: set `POLICY_FAIL_CLOSED=true` (and optionally `ECONOMICS_FAIL_CLOSED=true`)
on PIS/card. Shared telemetry: `@buffrsandbox/telemetry` (`createTraceMiddleware`) —
closes M92 duplicate middleware. Naming/unbundle CI: `npm run guard:naming`.

**Closed / partial (naming + unbundle pass):** A6/A7/N94 tenant middleware spread;
M92 shared telemetry package; synthetic/bank read-path unbundle; NAMQR orchestration
writer; `0045`/`0046` SQL; product UI `/namqr` + shared primitives in
`apps/web/components/ui.tsx`; `docs/marketing.md` + `docs/sitemap.md` sync; Docker
runtime verified 2026-08-28 (`guard:naming` in `npm run ci:static`).

A few items are already covered elsewhere and not repeated in full here:
- Q29 (realism/scale KPI vs. current ~223/~1,700 seed) — see `docs/prd.md` gap #1.
- Q44/47/48/51 (mentors, join-requests, surveys) — **closed** (2026-08-27): real schema
  + endpoints shipped, see `docs/hackathon-service-design.md` §5. Q45/46/49/50
  (visibility policy, skills-based matching, pre-auth observer role, mentor
  conflict-of-interest) remain open — those are policy/auth decisions, not missing CRUD.
  Chat/messaging (part of Q44's framing) stays open — see the collaboration-layer note
  in `docs/prd.md` gap #4 for why (no websocket/event-bus pattern exists in this
  codebase yet); `hackathon_submission_comments` covers asynchronous discussion instead.
- Q88 (identity-service Docker build appearing stalled) — resolved this session: it
  wasn't stalled, `npm install` was just running far slower than earlier builds in the
  same session (~230s vs. ~30-40s); root cause found later the same session — the host
  machine itself was resource-exhausted (load average 29-42, near-zero free memory),
  not a Docker or npm bug. See `docs/service-boundaries.md`.
- The Database Per Service question (implicit in the pasted decoupling guidelines,
  item 4) — **closed** (2026-08-27): see `docs/service-boundaries.md`'s finding section.
  bank-simulator-service and synthetic-data-service shared direct DB access to
  `bank_accounts`/`transactions`; this has been fixed — bank-simulator-service is now
  the sole writer, reached over HTTP.
- CoF (Confirmation of Funds) — raised alongside this backlog, not one of the 160
  numbered items, but a real gap: `cof_audit_logs` had no writer. **Closed**
  (2026-08-27 write path; **2026-08-28** unbundled to `cof-service`). See
  `docs/prd.md` reference-bank section and `docs/service-boundaries.md`.
- Service renaming/splitting (items 2 and parts of 10 in the pasted guidelines) —
  reviewed in `docs/service-boundaries.md`; renames + hackathon split + open-banking
  AIS/PIS/CoF unbundle are executed; standing rule now lives in that file.
- **A7 (auth cutover)** — **partial** (2026-08-28): migration window via
  `SANDBOX_ALLOW_HEADER_TRUST`; gateway org bind + `packages/auth` on money services;
  hard cutover = set env `false` + Bearer required.
- **I67–I72 (exit / licensing boundary)** — **partial** (2026-08-28): exit certificates
  hand-assembled (`POST …/exit-certificate` + `…/issue`); statuses `DRAFT`/`ISSUED`/`REVOKED`
  only (never `LICENSED`); `exit_reject_reason` catalogue + reject/revoke endpoints;
  `scripts/never-auto-licence-audit.sh` CI guard; see `0044_exit_reject_reasons.sql`.
- **J73 (nampost boundary)** — **closed** (2026-08-28): `scripts/nampost-boundary-guard.sh`
  in `npm run ci:static` / `.github/workflows/buffrsandbox-ci.yml`.
- **J75 (licence-adjacent status grep)** — **closed** (2026-08-28): covered by
  `never-auto-licence-audit.sh`.
- **M90 (CI pipeline)** — **partial** (2026-08-28): GitHub Actions `buffrsandbox-ci`
  runs schema audit, licence guard, nampost guard, migrate check, typecheck; no runtime
  integration tests yet (M91 still open).
- **M92 (shared cross-cutting libs)** — **partial** (2026-08-28): `@buffrsandbox/auth`,
  `@buffrsandbox/db`; per-service trace middleware still duplicated (no shared Nest logger
  package yet).
- **N94 (org-id spoof test)** — **partial** (2026-08-28): `scripts/n94-org-spoof-smoke.sh`
  documents probe; full fail-closed requires `SANDBOX_ALLOW_HEADER_TRUST=false`.

---

## Decisions (2026-09-01) — user directed: "take lead, answer them, implement, do best"

Every question below is answered. `[BUILT]` = shipped in this pass, verified against
the live dev DB and typechecked. `[DECIDED]` = a product/policy call, not a code
change (either nothing to build, or the build is named and deliberately deferred with
a stated reason). `[OPEN — external]` = genuinely outside Buffr's unilateral control
(a regulator relationship, a pitch meeting, a partner's own roadmap) — tracked, not
gating, per the standing "Build now" rule. Migration `0061` carries the new schema.

**A. Auth (1-10)** — identity-service stays the IdP (custom password+session, already
real — no Keycloak/Auth0: no vendor dependency justified yet). A2/A8: fintech M2M gets
its own credential type — `api_keys` (hash-only storage, `bs_` prefix, rotation via
revoke+reissue) `[BUILT]`, `POST/GET /api-keys`, `POST /api-keys/:id/revoke`,
`GET /api-keys/verify`. A3/F49: "observer" is a read-only scope on existing
membership/regulator roles, not a new role table (Wiebe: don't multiply role tables)
`[DECIDED]`. A4: 24h session TTL (already built) + re-auth is sufficient; no
special long-lived token `[DECIDED]`. A5: Buffr-managed credentials for MVP; SSO
federation only once a host bank asks `[DECIDED]`. A6: inter-service auth today is
`x-org-id` trust behind `SANDBOX_ALLOW_HEADER_TRUST` (sandbox-tier, not mTLS)
`[DECIDED, already true]`. A7: migration window stays open until a host bank needs the
hard cutover (`SANDBOX_ALLOW_HEADER_TRUST=false`) `[DECIDED, already partial]`. A9/N96:
`audit_events.auth_method` now records which credential type authenticated the actor
(`session`/`header`/`operator_fallback`, sourced from `@buffrsandbox/auth`'s existing
`x-auth-trust-mode` header — that plumbing already existed, it just wasn't landing in
the audit row) `[BUILT]`. A10: already answered — nothing was blocked.

**B. Workspace isolation (11-20)** — B11: new workspaces opt in to real isolation
when it exists; old ones keep the shared seed `[DECIDED]`. B12: compute unit stays
DB-scoped rows for now — deliberately NOT building Docker-socket-per-workspace
provisioning this pass; handing a Node service access to the Docker socket is a real
attack-surface decision that deserves its own security review, not a rushed add
`[DECIDED — explicit non-build, named risk]`. B13/V148/W151: idle-timeout sweep
`[BUILT]` — `workspaces.idle_timeout_minutes`/`last_active_at`/`idle_warned_at`,
`POST /:id/touch`, `POST /sweep-idle` (warns at 80% via `workspace_idle_warning`
template, then auto-transitions to a new terminal status `ABANDONED` — distinct from an
operator-initiated `SUSPENDED` so the exit pack never confuses idle-expiry with a real
pause). No in-process cron exists anywhere in this stack, so `/sweep-idle` is meant to
be invoked by an external scheduler — tracked under M90/M91. B14: one workspace per
active `sandbox_application` `[DECIDED, not yet enforced as a hard constraint]`.
B15: stays synchronous — provisioning a DB row is fast enough that async 202+poll adds
complexity with no current benefit; revisit when B12 gets real compute `[DECIDED]`.
B16: reset-to-seed clears synthetic data only, never audit/observation history
`[DECIDED]`. B17: workspaces are synthetic-only until graduation, no exceptions
`[DECIDED, hard rule]`. B18: fintech + assigned case officer already both see live
state via Observation Deck's role-based fan-out `[DECIDED, already true]`. B19: a
mid-test track change does not auto-terminate the workspace — a case officer must act
`[DECIDED]`. B20: SLA cap stays advisory metadata (`testing_agreements.consumer_cap`,
surfaced via `breach-status`), not a hard block — locking a fintech out mid-test on a
metadata field is worse than a late-caught breach `[DECIDED]`.

**C. Reference bank (21-28)** — C21/23/24 closed (PIS shipped; idempotency replay +
per-request scenario selection shipped in `0058`, prior pass). C22: insufficient-funds
stays a request-time condition (already 422 in `bank-simulator-service`), no separate
account-level state needed `[DECIDED, already true]`. C25: QR tamper/spoof testing is
a NAMQR-specific concern, out of this scope `[DECIDED]`. C26: error-taxonomy mapping
against the real Namibia Open Banking Standards stays incremental as gaps surface
`[OPEN, low priority]`. C27: uniform fault-injection difficulty across institutions for
now; a difficulty curve is a marketing/pedagogy call for later `[DECIDED]`. C28: the
newly-programmatic fault codes and idempotency responses are auto-checkable; the
`VendorScorecard`'s qualitative dimensions still need human judgment `[DECIDED]`.

**D. Synthetic data (29-36)** — D29: realism/scale KPI (10k/15k/30M) is a Phase-5
scale milestone, not urgent while API surface work is incomplete `[DECIDED, deferred]`.
D30: no cost ceiling forcing K8s at current scale `[DECIDED]`. D31: publish scenario
personas in `docs/marketing.md` — discovery beats organic guessing `[DECIDED, doc
follow-up, not done this pass]`. D32: seed generation is deterministic (same seed →
same dataset) for regulator audit reproducibility `[DECIDED, matches current seed.ts
behavior]`. D33: realism is asserted, not yet reviewed by an actual Namibian bank
`[OPEN — external, tracked for the BoN/NAMFISA relationship]`. D34: not yet
cross-checked against the FSCA survey gaps named in `docs/ai-ml-sandbox-reference.md`
`[OPEN]`. D35/D36: the PII-attestation gate has only ever been designed against
vendor uploads, never run against the seed itself — a real gap; not closed this pass
(closing it honestly requires running the actual attestation check and producing an
artifact, not just asserting one exists) `[OPEN, named as the next concrete increment]`.

**E. Marketplace (37-43)** — E37/38: any vendor can submit; DRAFT is the de facto
moderation queue before PUBLISHED (existing transition, now explicitly the review gate)
`[DECIDED, already true]`. E39: Test-in-Sandbox should pre-load vendor-specific
context once workspace-service has real compute to seed (depends on B12)
`[DECIDED, blocked on B12]`. E40: regulators do NOT browse the marketplace by default —
matches prd's own "would risk looking like informal pre-approval" warning `[DECIDED]`.
E41: free during MVP `[DECIDED]`. E42: scorecards stay private per evaluating host
bank by default — one bank's assessment shouldn't leak to a competitor without vendor
consent `[DECIDED]`. E43: a vendor can already see their own scorecards via
`GET /scorecards?listing_id=`, no new endpoint needed `[DECIDED, already true]`.

**F. Hackathon (44-51)** — F44: testing platform first; hackathon is an engagement
channel, not the core product — team-matching/mentors already shipped, further phases
opportunistic `[DECIDED]`. F45: host-bank + regulator visible by default, not fully
public (Zimbabwe IP-confidentiality finding) `[DECIDED]`. F46: lightweight
join-requests board is sufficient for MVP; skills-based matching deferred `[DECIDED]`.
F47 already shipped. F48: hackathon outcomes recommend `sandbox_application` creation
for a human to action — never auto-create (matches the "not a licence" boundary: a
hackathon win shouldn't auto-grant regulatory status either) `[DECIDED, already true —
grants_sandbox_access is documentation-only by design]`. F50: extend the
conflict-of-interest guard to mentors only once mentors actually score submissions —
they don't today, so no change needed yet `[DECIDED, deferred]`. F51: retention =
2 years post-event then soft-delete; no platform-wide retention-job framework exists
yet to automate the sweep `[DECIDED, policy only]`. Buffr HQ vision (spatial venue,
SFU video, avatars, gamification engine): explicitly sequenced AFTER the core testing
platform gaps, given it's a multi-week build on its own `[DECIDED, deferred]`.

**G. Observation Deck (52-59)** — G52: was a hypothesis, shipped anyway on its own
differentiation logic — answered by having built it `[DECIDED, already true]`. G53:
Deck stays read-only telemetry; case notes happen elsewhere, kept structurally separate
from the system-of-record `[DECIDED]`. G54: all assigned regulators on a cross-regulator
application see identical core state; case-officer notes are private per-regulator
`[DECIDED]`. G55: "live" means a fast poll (~30s), described honestly as near-real-time,
not websocket-push `[DECIDED]`. G56: transaction/API-call-level telemetry only, never
business logic — already true by construction (the telemetry table has no code fields)
`[DECIDED, already true]`. G57/R123/W154: multi-supervisor disagreement resolves via a
named escalation — Buffr platform ops convenes a joint review; no automatic tie-break
`[DECIDED, one consistent answer across all three questions]`. G58: Deck stays view-only
in-platform; CSV export is a reasonable next increment `[DECIDED, not built this pass]`.
G59/V146: cap-breach and fault-injection scenarios now push a notification the moment
they're observed `[BUILT]` — `observation-deck-service`'s `breach-status` fires
`breach_alert` on a detected breach; `bank-simulator-service` fires
`fault_injection_fired` from every fault trigger point (account-level and per-request,
transactions/payments paths). Both are triggered by the request that surfaces the
condition, not a background poll — an honest middle ground given no event bus exists.

**H. Track assignment (60-66)** — H60: Notification track not yet pitched to any
supervisor `[OPEN — external, non-gating]`. H61: if never adopted, `track` simply never
gets set to `NOTIFICATION` in production — schema stays regardless, since Buffr's
roadmap doesn't depend on regulator adoption timing `[DECIDED]`. H62/H63: every
`eligibility_snapshot` is now explicitly labeled `advisory_only: true` with a fixed
disclaimer string, closing the "could become a de facto decision" risk by making the
advisory framing impossible to miss in the API response itself `[BUILT]`. H64: no
enforced SLA (Buffr can't compel regulator response times); `sandbox_applications` already
carried an unused `sla_due_at` column — `submitted_at`/`info_requested_at` are now
populated so the gap is at least measurable, not enforced `[BUILT — reporting only, no
enforcement]`. H65: additional rubrics seeded on demand as fintechs in those categories
apply, not speculatively `[DECIDED, deferred to demand]`. H66: only the microlending
rubric has run in practice `[OPEN, honest]`.

**I. Exit pack (67-72)** — I67/68/70/71 already partial/closed. I69: amendment after
issuance = revoke + reissue referencing the prior certificate via
`evidence.superseded_certificate_id` — never mutate an issued certificate in place,
matching the immutable-ledger-row philosophy `[DECIDED, uses existing endpoints, no new
code]`. I71: a host bank sees an exit certificate only if explicitly shared via the
marketplace/procurement flow, never open by default `[DECIDED]`. I72: already answered
— `never-auto-licence-audit.sh` in CI IS the automated check being asked about.

**J. Non-goal enforcement (73-75)** — already closed/partial (nampost-boundary-guard,
never-auto-licence-audit, both wired into `ci:static`).

**K. Cross-border/GFIN (76-79)** — K76: a bilateral MOU (Botswana) can come before GFIN
membership; schema already supports ad hoc partner codes `[DECIDED, already true]`.
K77 already answered by the existing schema design. K78: only a summary + notification
crosses the border, not the full evidence pack — data minimization `[DECIDED]`. K79: no
outreach yet `[OPEN — external]`.

**L. Regulator relationship (80-87)** — all external/business-development, explicitly
tracked as open and non-gating per the standing "Build now" rule `[OPEN — external, by
design]`.

**M. Operational readiness (88-93)** — M88/89/93 already resolved/documented. M90: CI
stays schema/licence/nampost/naming/typecheck; a staging environment doesn't exist yet
to run real integration tests against `[DECIDED, deferred]`. M91: this pass's new
endpoints were smoke-tested live against the dev DB (documented in the session, not as
a committed script this time) — a committed regression suite is still the real gap
`[OPEN, partial evidence only]`. M92: shared telemetry package exists; a shared Nest
logger package is deferred until a second service duplicates enough logging logic to
justify the extraction (anti-premature-abstraction) `[DECIDED, deliberately deferred]`.

**N. Data model/tenancy (94-97)** — N94 already partial. N95: `organization_members`
and `application_regulators` are genuinely different — confirmed by schema, no overlap
`[DECIDED, confirmed]`. N96: closed by A9's `auth_method` column — same retention
window for pre/post-auth events today (no regulatory basis yet to differentiate), field
exists for future use `[BUILT]`. N97: offboarding = `organizations.status`
ACTIVE→SUSPENDED→CLOSED (already supported) + soft-delete at the application layer;
audit trail retained indefinitely regardless `[DECIDED, uses existing status enum]`.

**O. Cross-cutting (98-100)** — O98: annual re-scan cadence, not automated `[DECIDED]`.
O99: no single owner; Buffr platform ops holds the backlog, distributed to implied
service owners as the doc itself already states `[DECIDED]`. O100: a full
implemented/designed-only/not-started audit pass is worth doing once this
implementation pass settles, not against a moving target `[DECIDED, deferred]`.

**P-X (101-160) — journeys, flows, notifications, failure paths, visibility.** Most of
Part 2 is frontend/product-copy work (`apps/web`) or reduces to an answer already given
above (multi-supervisor disagreement → G57/R123/W154; sharing/visibility → G53/G54).
Concretely decided or built from this pass: P103/H63's advisory labeling now means a
fintech sees the eligibility score AND its advisory framing together. P106: fault
scenarios are self-evidently test-injected to the fintech's own logs — the
`scope: 'per_request'` / `error_behavior` field in the bank-simulator response already
tells them, no extra UI needed. P108/V150: exit and host-bank notification both route
through the existing notification schema and I71's sharing rule. R119/R127: case
officer round-robin assignment (least-open-caseload among REGULATOR-role users) and a
caseload-visibility endpoint `[BUILT]` — `POST /applications/:id/assign-case-officer`,
`GET /case-officers/:userId/caseload`. R121: requesting more info pauses the SLA clock
`[BUILT]` — `POST /applications/:id/request-info` / `.../info-received`, backed by
`info_requested_at`. R124/U143/U145 already answered by existing fields/docs. R125:
Progress Reports stay fintech-uploaded documents — auto-generating a NAMFISA-format
report without their sign-off would be presumptuous `[DECIDED]`. R126/T134: emergency
stop, audit-logged with actor + role `[BUILT]` — `POST /workspaces/:id/emergency-stop`.
S128: vendor vs. fintech are already distinguishable by `org_type` `[DECIDED, already
representable]`. T133 partial answer stands; a full multi-jurisdiction onboarding
runbook is premature to generalize from one regulator (CRAN) `[DECIDED, deferred]`.
T135: Buffr stays out of disputes unless both parties explicitly ask — keeps the
platform neutral `[DECIDED]`. T136: no ticketing system yet; direct contact for MVP
`[DECIDED, deferred]`. T137/X160: operator-scoped actions (emergency-stop, case-officer
reassignment, org export) are the highest-priority slice of "operator access needs its
own gate" — audit-logged the same way as any other action via `auth_method`, though a
full role-check middleware for PLATFORM_ADMIN-only routes is not yet built (today these
endpoints are reachable by anyone who can reach the service, same sandbox-tier trust
level as everything else) `[PARTIAL — audit trail built, authorization gate not yet]`.
T138: an org data-export endpoint now exists `[BUILT]` — `GET /orgs/:id/export`
(identity-service's own data only; application/regulatory/workspace data stays with
their owning services). U139: no auto-timeout/escalation on a silent regulator — H64's
SLA tracking is the mitigation, not an auto-transition (a sandbox shouldn't auto-reject
a real application over a slow regulator) `[DECIDED]`. U140: withdrawing an application
now auto-suspends any linked active workspace `[BUILT]`, audit trail preserved; DESTROY
stays a deliberate human action. U141/U142/U144: sandbox-tier synchronous HTTP with
no formal idempotency guard outside payments (0058) and no event bus — accepted risk at
current traffic, revisit if a real multi-step failure or write-conflict actually occurs
`[DECIDED, deferred]`. V147/V149: no SLA-miss escalation notification yet; no per-org
notification-channel config yet (EMAIL default for all) `[DECIDED, deferred to demand]`.
W151: idle-abandoned workspaces are now a distinct, honestly-labeled status (see
B13/G59) `[BUILT]`. W152/X158: no evaluation-cancellation or accept/decline gate exists
yet on the host-bank↔vendor flow — a real gap, not closed this pass `[OPEN, tracked
together since they're the same missing endpoint]`. W153: vendor delisting does not
cascade-terminate active workspaces — an in-progress fintech test shouldn't be punished
for the vendor's decision `[DECIDED]`. W155: no `evidence.disputed` flag yet for
remediation `[DECIDED, deferred, small]`. X156/X157: already true by construction
(org_id scoping; regulator notes stay regulator-only per G53/G54). X159: no "act as"
impersonation capability — deliberately not building it; it would need to be its own
audit-event type (matches T137) and adds attack surface with no current demand
`[DECIDED, not building]`.

---

## Part 1 — component/service gaps

### A. Authentication & authorization (currently none — headers trusted as-given)

1. What identity provider (Keycloak, Auth0, custom) replaces `x-org-id`/`x-user-id` header trust, and on what timeline relative to the remaining stalled-build diagnosis?
2. Should `identity-service` issue tokens for both human users (host bank staff, regulator staff) and machine-to-machine calls (fintech API keys), or are these separate credential types?
3. Once real auth exists, does "observer" become a first-class role, or a read-only scope on existing `organization_members`/regulator roles?
4. What's the session model for a regulator reviewing a Full Sandbox track application across weeks — long-lived session, re-auth per visit, or delegated API tokens?
5. Do host banks get SSO federation to their own IdP, or Buffr-managed credentials?
6. How does inter-service auth work today between `bank-simulator-service`,
   `open-banking-service` / `ais-service` / `pis-service` / `cof-service`, etc. —
   shared secret, mTLS, or nothing yet?
7. Once auth ships, is it a hard cutover on every header-trusting endpoint, or a migration window where both modes work?
8. What's the API key rotation/revocation plan for fintech participants integrating against the reference bank?
9. Should `audit_events` mark pre-auth "trusted header" actions differently from post-auth actions, given the audit trail's credibility depends on knowing which actions were genuinely authenticated?
10. Is `identity-service` blocking all other service development, or is there a mock-auth fallback so other services aren't stuck waiting on it? (As of this session, domain services — after the hackathon split and open-banking AIS/PIS/CoF unbundle, see `docs/service-boundaries.md` — are built against header-trust; nothing was blocked by identity-service not existing yet.)

### B. Workspace-service & Evaluation isolation

11. When real workspace isolation ships, does it require migrating existing shared-seed consumers, or can new workspaces opt in while old ones keep working?
12. What's the actual compute unit per workspace — a Docker Compose stack, a K8s namespace, or rows scoped by `workspace_id` in a shared DB? (Not fully resolved by the current "Docker Compose today, K8s later" decision — see the IDE/VDI gap in `docs/prd.md`.)
13. What's the idle-workspace timeout — auto-pause/terminate after how long?
14. Can one fintech run multiple concurrent workspaces, or is it one workspace per active `sandbox_application`?
15. Should provisioning be synchronous, or async with a status poll (matching the "202 Accepted + polling URL" pattern used elsewhere)?
16. Does "reset to seed" clear only `synthetic_customers`/`accounts`/`transactions`, or also any observation/audit history the workspace generated?
17. Should a host bank's real (non-synthetic) open-banking API ever be reachable from inside a workspace, or is a workspace strictly synthetic-only until graduation?
18. Who sees a workspace's live state while a test runs — just the fintech, or also the assigned regulator/case officer in real time?
19. What happens to an active workspace if its `sandbox_application`'s track changes mid-test (Notification → Full Sandbox)?
20. Is the Testing Agreement's SLA cap technically enforced by `workspace-service`, or just recorded as metadata?

### C. Reference bank / fault-injection completeness

21. Is PIS (payment initiation, not yet built) scoped for Phase 4, and does it reuse the existing `error_behavior` metadata pattern from the AIS path?
22. Should insufficient-funds be an account-level state (like current error accounts) or a request-time condition (amount exceeds balance)?
23. For per-request (vs. per-account) scenario selection — what's the actual trigger (a header, a special account ID, a test-mode flag)?
24. Does duplicate idempotency-key replay testing need a new endpoint, or does it validate existing handling once write paths exist?
25. Is QR payload tamper/spoof testing in scope for this reference bank, or a separate NAMQR-specific concern?
26. How closely do error response bodies match the real Namibia Open Banking Standards error taxonomy — mapped already, or only done for the success-path schema?
27. Do all 5 institutions in `bank-simulator-service` need identical fault-injection coverage, or can some be "harder" to give fintechs a difficulty curve?
28. Is fault-scenario handling scored automatically against expected behavior, or judged by a human for the `VendorScorecard`?

### D. Synthetic data realism & scale

29. See header note above.
30. Is there a cost/performance ceiling on the current Docker Compose setup that would force K8s migration specifically for data volume, separate from service-count reasons?
31. Do the named scenario personas (credit-scoring, SME cashflow, multi-bank PFM) need to be published so fintechs know what to test against, or is discovery meant to be organic?
32. Should synthetic data generation be deterministic (same seed → same dataset) for regulator audit purposes, or randomized per environment?
33. Who validates "realism" — has an actual Namibian bank reviewed the distributions, or is realism currently asserted rather than tested?
34. Does the FSCA survey data in `docs/ai-ml-sandbox-reference.md` point to specific realism gaps (e.g., informal-economy transaction patterns) the current seed doesn't cover?
35. Does the PII-attestation gate run against the seed data itself, or only against vendor-uploaded datasets — has the seed actually been checked, or only designed to be checkable?
36. If a regulator asks "prove this contains no real customer data," is there an audit-ready attestation artifact today, or only a design intention?

### E. Marketplace-service

37. Who can list on the marketplace — any vendor, or only ones pre-vetted by a host bank or Buffr, and who does that vetting?
38. Is listing self-service with post-hoc moderation, or an approval workflow (submit → review → publish)?
39. Does "Test in Sandbox" on a listing auto-provision a workspace pre-loaded with that vendor's integration point?
40. Is Discovery meant for host bank innovation teams only, or could a regulator browse it too — and would regulator browsing risk looking like informal pre-approval, given the "not a licence" boundary?
41. What's the commercial model — free during MVP, or fees to vendors/host banks from the start?
42. Do vendor scorecards persist across multiple host banks evaluating the same vendor, or stay private to each evaluator?
43. Can a vendor see their own scorecard results, or only the host bank that ran the evaluation?

### F. Hackathon service — the collaboration-layer gap

44. Is a follow-up phase for team-matching/mentors/observers actually roadmapped, or does it need a product decision first — is this a testing platform with an occasional hackathon feature, or a hackathon platform that also does sandbox testing?
45. Does "sharing learnings" need to be public, regulator-only, or host-bank-only visible, given the Zimbabwe IP-confidentiality finding in `docs/prd.md`?
46. Is a lightweight "looking for teammates" board sufficient, or does team formation need real skills-based matching?
47. Should a mentor role be added to the schema now (even unused) for a cheap migration path later, or deferred until there's a concrete program?
48. Does the hackathon-to-sandbox pipeline auto-create a `sandbox_application` for winning teams, or just recommend it for a human to action? (Currently: neither — `grants_sandbox_access` is documentation-only, see `docs/hackathon-service-design.md`.)
49. Given auth doesn't exist yet, should "observer" access be designed now against a placeholder role, or is that premature before real authentication ships?
50. Does the judge conflict-of-interest guard need to extend to mentors once that role exists?
51. Is there a retention/deletion policy for hackathon submissions and associated code/IP after an event ends?

### G. Observation Deck & regulator experience

52. Did a regulator actually ask for the cross-cohort analytics view (time-to-exit, cap-breach frequency), or is it currently a hypothesis about what BoN / NAMFISA / CRAN would want?
53. Can a regulator leave feedback/notes on a live workspace through the Deck, or is it strictly read-only telemetry with feedback happening elsewhere?
54. Do BoN, NAMFISA, and CRAN (when assigned) see different views of shared cross-regulator applications, or identical views with role-based filtering only?
55. Is "live" true real-time (websocket/push) or a fast poll — and does that distinction matter for how it gets described to regulators?
56. Does the Deck expose anything about a fintech's underlying code/business logic, or strictly transaction/API-call-level telemetry?
57. Given multi-supervisor review is shipped — what happens when assigned supervisors disagree on an application spanning remits (e.g., wallet-plus-microlending for BoN+NAMFISA; mobile money / USSD for BoN+CRAN; NamPost postal-financial for CRAN+banking supervisors)?
58. Can a regulator export Observation Deck data for their own internal reporting, or is it view-only inside the platform?
59. Are case officers notified (push) when a workspace hits a fault-injection scenario or cap breach, or is monitoring pull-only today?

### H. Track assignment, eligibility & the Notification track's regulatory status

60. Since Notification doesn't exist at BoN / NAMFISA / CRAN as a Buffr-hosted self-certify track today, has it actually been pitched to any of them, or is it still only encoded in the schema? (Build does not wait on that pitch.)
61. If no supervisor adopts a self-certify track, does `track` simply never get set to that value in production, or does the Notification concept get removed?
62. What does `eligibility_rubric_configs` actually score today, and has any regulator (BoN, NAMFISA, or CRAN) reviewed/approved the rubric, or is it still Buffr's own working hypothesis?
63. Is there a risk that a well-designed `eligibility_snapshot` becomes a de facto track-assignment mechanism in practice, even though the intent is advisory-only? (See `docs/prd.md`'s "Track assignment is not Buffr's call" paragraph.)
64. Is there an SLA on regulator response time from "snapshot submitted" to "regulator has actually looked at it," and is it enforced or just hoped for?
65. Given Ghana/Uganda/Zambia/Mauritius/Egypt run parallel vertical tracks, does Namibia's multi-supervisor model (BoN + NAMFISA default; CRAN rail-triggered) need additional rubrics for products that straddle remits (e.g., virtual-asset, USSD+payments, postal-financial)?
66. Has `type_definition`-driven rubric configuration actually been tested with a second rubric, or has only the microlending rubric run in practice?

### I. Exit pack, evidence & the licensing boundary

67. Is `sandbox_exit_certificate` auto-generated from `audit_events`, or hand-assembled by a case officer using system evidence as input?
68. Is `exit_onward_path` a required field capturing what a graduate does next (PSD-1 licensing, banking license, market exit), or optional metadata?
69. Can a regulator revoke or amend an exit certificate after issuance if new information emerges, or are certificates immutable once issued?
70. Is there a standard reason-code taxonomy for a rejected/failed exit, or is rejection currently free-text?
71. Beyond the issuing regulator and the fintech, can a host bank see an exit certificate as part of procurement due diligence?
72. Is the "never auto-issue a licence" guarantee tested anywhere (an automated check that no code path sets a licence-adjacent status), or enforced by convention/code review only?

### J. Non-goal enforcement (technical, not just documented)

73. Is there a CI check that fails the build if `nampost_platform`-specific env vars or connection strings appear in the buffrsandbox repo, or is that separation currently just discipline?
74. Has the PII-attestation gate for synthetic datasets actually been implemented and tested against a known-PII sample, or does it exist as design intention only?
75. Has the codebase been grepped for anywhere a status value could read as "approved"/"licensed" on the exit pack, or is that just a naming convention people are trusting themselves to follow?

### K. Cross-border / GFIN

76. Given Africa's GFIN presence is thin (only Tunisia's CBDC/Banque de France pilot found), is GFIN membership a prerequisite for `gfin_share_records` to be used, or could a bilateral MOU (e.g., with Botswana) come first?
77. Does `partner_regulator_code` assume a 1:1 mapping to a known regulator registry, or does it need to support an ad hoc/unlisted regulator for a first bilateral arrangement?
78. What actually crosses the border in a `gfin_share_records` entry — the full evidence pack, a summary, or just notification that a test occurred?
79. Has anyone reached out to Bank of Botswana about a bilateral test/data-sharing pilot, given its Fintech Portal is the closest African peer, or is that still aspirational?

### L. Regulator relationship & business strategy

80. Has BoN's Innovation Hub, NAMFISA, and/or CRAN actually seen the "we're proposing to be your sandbox's **shared digital infrastructure**" framing, or is that still an internal thesis awaiting pitch meetings? (Development does not wait on those meetings.)
81. Is there a funding model for BoN / NAMFISA / CRAN use of the platform — free public good, fee-based, or a grant-funded pilot?
82. Does NAMFISA's next cohort after microlending (2024, 10 applications/3 approved) have a confirmed sector and date, and is that the nearer-term integration target versus BoN's process and CRAN postal/ICT-rail cases?
83. Would BoN (or NAMFISA / CRAN for their own transparency lists) accept Buffr Sandbox publishing a public list from `sandbox_exit_certificates` equivalent to BoN’s admitted-firms list, or does that need explicit regulatory sign-off first?
84. Is there an existing relationship with any of the researched host banks (FNB Namibia, Bank Windhoek, Standard Bank Namibia, Nedbank Namibia, NamPost) for the marketplace/procurement side, or is that entirely prospective?
85. If BoN, NAMFISA, and/or CRAN decline to formally endorse the platform as "theirs," does it still have standalone value as a vendor-neutral pre-regulatory testing layer? (Canon answer leaning yes — shared infra thesis does not require exclusive endorsement.)
86. Is there a defined go/no-go milestone tied to a specific regulator meeting or demo date, or is development proceeding without an external checkpoint? (**Standing rule:** no wait gate on BoN / NAMFISA / CRAN digital or policy programmes — platform ships on Buffr’s roadmap; “planned ICT sandbox” is CRAN’s policy clock only.)
87. Given Botswana's head start (launched March 2026), does that competitive timing change the priority order of any phase above?

### M. Operational readiness

88. See header note above (resolved this session — slow build, not a hang).
89. Are the other stalled-at-the-time services independent enough to build/test without `identity-service` finishing, or did the stall block real progress across the board? (Resolved: yes, independent — each service's Dockerfile/build is self-contained.)
90. Is there a CI pipeline running these builds, or is this still local-only — and if local-only, what's the "works on my machine" risk later?
91. What's the actual test coverage across the shipped services — automated regression, or manual/curl verification so far? (Currently: curl verification only, no automated test suite.)
92. Is there a shared library for cross-cutting concerns (logging, error format, audit-event emission) across the NestJS services, or is each service reimplementing it independently?
93. Is there a documented service dependency graph? (See `docs/service-boundaries.md`'s ownership map, added this session.)

### N. Data model & multi-tenancy

94. With `x-org-id` trusted from the header and no auth behind it, has anyone actually tested what happens if a client sends someone else's org-id — even as a known, accepted pre-auth risk?
95. Are `organization_members` and `application_regulators` genuinely different tables with different semantics, or is there silent overlap worth confirming?
96. Does `audit_events`' FORCE RLS retention policy distinguish pre-auth events (lower trust) from post-auth events, or are they treated identically?
97. Is there a tenant-offboarding path (a host bank or fintech leaving) that reconciles with long-term audit retention, or does that conflict remain unresolved?

### O. Cross-cutting

98. Is the Africa competitive scan dated/versioned so it can be re-run periodically, since "no peer has this yet" is a claim that decays? (It's dated 2026-08-27 in `docs/prd.md`; no re-run cadence defined yet.)
99. Is there a single owner for closing this list, or does it distribute across the implied service owners (identity, workspace, marketplace, hackathon, observation)?
100. Given how often this list surfaces "design intention vs. actually implemented/tested" as the recurring gap — would an explicit audit pass (implemented / designed only / not started) across every PRD claim be worth doing before adding new scope?

---

## Part 2 — systems, flows, and journeys by persona

Journey-shaped rather than component-shaped: walk each persona start-to-finish, and
interrogate the handoffs *between* services rather than the services themselves.

### P. Fintech/TPP journey (Discovery → Exit, end-to-end)

101. What does a fintech see in the first 60 seconds after landing on Buffr Sandbox — a marketplace to browse, or a "start your sandbox application" prompt — and which is the honest entry point today?
102. Between submitting an `eligibility_snapshot` and getting a track assignment, what does the fintech's dashboard show — "pending," a queue position, an estimate — or nothing until the regulator acts?
103. If a snapshot scores poorly, does the fintech see the score/reasoning, or only the regulator's eventual decision — is there a self-service "why wasn't I approved" moment?
104. Once a workspace provisions, does the fintech get a guided first-run (walkthrough, sample calls) or a bare credential set and API docs?
105. Can a fintech pause a test and resume later without losing state, or does pausing risk hitting the workspace idle-timeout and losing progress?
106. When a fintech hits a fault-injection scenario (e.g., `consent_expired`), do they get any in-product hint it was intentional, or must they infer it — and does that change what the exit pack credits them for?
107. Does a fintech see their own `VendorScorecard` before it's shared with a host bank or regulator, or is scoring opaque until a formal review?
108. What does "exit" feel like from the fintech's side — a dashboard event, an email, a case-officer call — and does the fintech fill in `exit_onward_path` themselves, or does the regulator assign it?
109. If a Full Sandbox test spans multiple supervisors (BoN + NAMFISA; BoN + CRAN; or all three), does the fintech interact with one unified thread, or track separate regulator threads themselves?
110. Can a fintech re-apply after a rejected exit, and does the new application see the prior attempt's history, or start clean?
111. Is there a path from Discovery straight into Evaluation without ever formally engaging a regulator — a "just let me test" mode below even the Notification track?

### Q. Host bank journey (procurement flow)

112. Does a host bank's innovation team need an internal approval step (e.g., budget sign-off) before a vendor evaluation starts, or is "Test in Sandbox" a single click with no host-bank-side gate?
113. When a host bank shortlists 3 vendors for the same use case, can they run identical scenarios across all 3 for a fair side-by-side scorecard, or does each vendor's test get configured independently?
114. Does a host bank see a vendor's scorecard results from *other* host banks' prior evaluations (reducing duplicate work), or does every host bank start from zero?
115. What's the actual handoff artifact when a host bank moves a vendor from sandbox to a real pilot — does the platform produce an integration report or credential handoff notes, or does that happen entirely outside it?
116. Can a host bank invite a vendor who isn't yet marketplace-listed to a private evaluation, or is Evaluation only available for already-listed vendors?
117. Does a host bank's compliance/risk team have its own view into Evaluation, separate from the innovation team running the test?
118. If a host bank's evaluation surfaces a fault-injection failure, is that visible to the regulator too, or does it stay private unless the vendor is also pursuing a formal sandbox track?

### R. Regulator journey (case officer flow)

119. When an application arrives, is a case officer assigned automatically (round-robin, sector expertise) or manually by a regulator admin?
120. Is a case officer's workday — pending queue, active workspaces to monitor, progress reports due — unified in one dashboard, or scattered across views?
121. Can a case officer request more information mid-review, and does that pause the application's SLA clock or keep it running?
122. When multiple supervisors (e.g. BoN and NAMFISA, or BoN and CRAN) review the same application, do they share one thread, or operate in silos and reconcile only at a decision point?
123. If assigned supervisors disagree on track assignment or exit outcome, what's the actual resolution mechanism — a named escalation path, a platform-scheduled joint meeting, or is this currently undefined? (Applies to BoN↔NAMFISA, BoN↔CRAN MoU cases, and three-way applications.)
124. Is a case officer's identity attributed in the audit trail (individual accountability), or is "the regulator" one undifferentiated actor in the data model?
125. Are NAMFISA's stage-5 Progress Reports structured data pulled from observation records, or a document the fintech uploads separately — and if the latter, is there a gap between what the platform observed and what gets reported?
126. Can a regulator emergency-stop an active workspace mid-test, and what happens to the fintech's in-progress state if they do?
127. Is a case officer's caseload capacity visible in the product (e.g., "12 active applications"), or invisible to the system?

### S. Vendor (marketplace) journey

128. Is "vendor" (marketplace-browsed tech provider) the same actor type as "fintech" (regulatory sandbox applicant), or two genuinely different personas sharing infrastructure — and does the product ever make that distinction clear to the user?
129. Does a vendor need any regulatory-track status (Notification/Full Sandbox) to be marketplace-listed, or is listing entirely separate from sandbox status?
130. Can a vendor decline a host bank's evaluation invitation, and is that visible to other host banks (reputational signal) or private?
131. Is updating a listing self-service, or does every change re-enter a moderation queue?
132. Does a vendor get aggregate analytics (listing views, evaluations completed), or only per-evaluation feedback?

### T. Platform operator (Buffr) journey — internal ops

133. What does onboarding a brand-new regulator (a future GFIN peer, or deepening CRAN
    ICT-cohort ownership beyond rail-triggered join) actually involve on the platform side —
    new tenant, new rubric configs, new admin account — and is that process documented or
    still ad hoc?
    **Partial answer (2026-08-28):** CRAN is a **first-class** Namibia-pack `regulators`
    entry and marketing/Deck audience **now** (build does not wait for ICT sandbox policy).
    Self-contained facts: Communications Act 8 of 2009 mandate (telecom/broadcast/postal/
    spectrum; no “sandbox” in the Act); ICT sandbox *planned* ISBP 2026–2030; MoUs
    BoN↔CRAN 2024-12-06 and NAMFISA↔CRAN 2023-11-27; pack `default_dual: false` with
    expanded `join_when` (postal / USSD / ICT / MoU sludge). **Closed (seed):**
    `0021_seed_cran_regulator.sql` INSERTs CRAN (BON+NAMFISA remain in `0004`). Full
    operator onboarding runbook for arbitrary new jurisdictions still open.
134. Who at Buffr can pause or terminate a workspace outside the regulator's own controls (e.g., detected abuse), and is that action itself audit-logged the same way regulator actions are?
135. If a dispute arises — fintech vs. host bank over scorecard fairness, or fintech vs. regulator over track assignment — does Buffr have a defined mediation role, or stay out of it entirely?
136. Is there a support/ticketing flow for a fintech stuck mid-test (workspace won't provision), and what's the target response time?
137. Does Buffr have platform-wide visibility into every workspace worth monitoring — and if so, how does that reconcile with "regulators see only what they're supposed to," i.e., does operator visibility need its own access controls and audit trail as a de facto backdoor?
138. What's the actual offboarding process when a host bank or fintech leaves — data export, formal closure, or just account deactivation?

### U. Cross-persona system flows & state machines

139. Walk the full state machine for `sandbox_applications.track`: who can set it, from which states, and can it get "stuck" if a regulator goes silent?
140. If a linked `sandbox_application`'s status changes (e.g., withdrawn), does its `Workspace` auto-terminate, or persist until someone manually cleans it up?
141. Are cross-service calls (workspace-service → observation-deck-service, bank-simulator-service → synthetic-data-service) idempotent — can a retry safely re-run without double effects?
142. Is there an event bus between services, or direct synchronous HTTP — and if synchronous, what happens to a multi-step chain (provision → seed → start observation) if step 2 fails after step 1 succeeds?
143. When an exit certificate generates, does it pull live from `audit_events` at generation time, or snapshot data that could later change if the workspace keeps running post-exit?
144. If multiple assigned supervisors (BoN, NAMFISA, and/or CRAN) write a decision to the same application concurrently, is there conflict resolution, or a last-write-wins risk?
145. Is there a documented "source of truth" diagram — which service canonically owns which object — given `Workspace`, `sandbox_application`, and observation records all reference each other? (Partially answered — see `docs/service-boundaries.md`'s ownership map.)

### V. Notifications & communication flows

146. When a fault-injection scenario fires mid-test, who's notified in real time — logged only for later Observation Deck review, or pushed to the case officer immediately?
147. If a regulator misses their own SLA reviewing a snapshot, is there an escalation notification, or does the application sit silently?
148. Is a fintech proactively warned before their workspace hits its idle timeout, or do they only find out when it's already gone?
149. What's the notification channel matrix per persona (email/in-app/webhook), and is it configurable per organization or fixed platform-wide? (Schema supports EMAIL/SMS/WEBHOOK per-send; no per-org default-channel config yet.)
150. When an exit certificate issues, is the originating host bank (if procurement-driven) notified automatically, or only if they separately ask?

### W. Journey failure/exception paths

151. If a fintech abandons a test halfway, does the workspace auto-expire, and does that count as a "failed" exit or a silent non-event with no record?
152. If a host bank cancels an evaluation mid-way, does the vendor get any notification/reason, or does the workspace just quietly go unused?
153. If a vendor delists mid-evaluation, does the in-progress workspace continue unaffected, or does delisting cascade to terminate active tests?
154. If assigned supervisors disagree at the exit stage (not just track assignment) — including BoN↔NAMFISA or BoN↔CRAN — is there a tie-break authority, or does the application stall until they agree offline?
155. If a `bank-simulator-service` bug gives a fintech an unfair pass or fail, is there a remediation path (re-run credited, evidence flagged unreliable), or does the exit pack stand as generated?

### X. Capability/visibility matrix across personas

156. Can one fintech see that another exists/is testing (even without seeing their data), or is workspace existence itself invisible cross-tenant?
157. Can a host bank see a regulator's internal case-officer notes on a fintech they're separately evaluating for procurement, or are regulator notes strictly regulator-only regardless of who else touches that application?
158. Can a vendor see which host bank is running an evaluation against them before accepting/declining, or is the requester anonymized until acceptance?
159. Does any regulator role have an "act as" capability to see the platform exactly as a specific fintech or host bank does — and if so, is that itself its own logged audit-event type?
160. Is there a persona that can see literally everything (the Buffr platform operator, presumably) — and is *that* role's own access gated by anything beyond "is a Buffr employee," given it's the single highest-privilege account in the system?
