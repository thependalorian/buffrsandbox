---
status: canonical
owner: Product owner
last_reviewed: 2026-11-09
supersedes: docs/UX_FLOWS.md, docs/design/journey-maps.md, docs/design/wireframes.md, docs/design/, docs/marketing.md
superseded_by:
---

# APP_FLOW

Self-contained journey canon for Buffr Sandbox (Vibe Coding Blueprint advanced UX layer). Read this before UI or journey work. Screen chrome and tokens: `docs/DESIGN_SYSTEM.md`. Schema: `docs/DATABASE.md`. Services: `docs/ARCHITECTURE.md`. Frontend experience north star (proposed baseline): `docs/FRONTEND_EXPERIENCE_SPEC.md`.

Every journey uses synthetic data, copy from `apps/web/lib/copy.ts`, and never states that exit grants a licence.

A journey is shipped when its acceptance criteria have a named automated or smoke check. Open gaps live in `docs/GAPS.md`.

## 1. System context

```mermaid
flowchart LR
  M[marketing] --> GW[api-gateway]
  W[web console] --> GW
  GW --> LC[sandbox-lifecycle]
  GW --> ID[identity]
  GW --> OB[oidc / ais / pis / cof / cop]
  GW --> RAILS[namclear / niss / ips / sadc-rtgs]
  GW --> WS[workspace-service]
  GW --> OD[observation / reglens]
  GW --> REV[tax / customs / e-invoicing / framework-register]
  W -.ticket then cookie, one host per app.-> ING[workspace-ingress]
  ING --> WNET[(internal network per workspace)]
  WS -.docker.-> WNET
  WNET --> EG[egress-proxy] --> GW
  OB --> BANK[bank-simulator]
  RAILS --> BANK
  BANK --> LEDGER[ledger / reconciliation]
```

Console: `apps/web/app/(console)/`. Marketing: `apps/marketing` on `:3101` (nine routes — section 9a; `/who-its-for` 308 → `/for/innovators`).

**Console route inventory (2026-11-11):** `docs/audits/console-route-matrix.json` — 43 `page.tsx` routes. **9** are disposition **A_journey_complete** (apply, audit, consents, innovator-profile, lifecycle, observation, platform-admin, workspaces, workspaces/[id]). **43** of 43 are width-sweep verified. Return paths on Apply and Lifecycle are journey-checked. Remaining B/C cells still need named journeys before they become A.

## 2. Persona entry map

| Persona | First marketing URL | First console URL | Job |
|---|---|---|---|
| Innovator | `/for/innovators` (marketing; `/who-its-for` 308 → `/for/innovators`) | `/innovator-profile` then `/apply` → `/lifecycle?id=` | Prove behaviour under supervision; exit evidence |
| Host | `/for/innovators#banks` (marketing) | `/marketplace` | Evaluate vendors without core risk |
| Regulator | `/for/supervisors` (marketing) | `/lifecycle` or `/observation` | Decide on instrument; supervise tests |
| Vendor | `/for/innovators#vendors` (marketing) | `/marketplace` | List, get evaluated |
| Operator | (direct) | `/platform-admin` | Orgs, break-glass, audit, data requests |

## 3. Console route index

| Route folder | Primary flow(s) |
|---|---|
| `innovator-profile` | 0 Innovator profile |
| `apply`, `lifecycle` | 1 Apply, 2 Review, 3 Multi-supervisor, 10 Evidence, 11 Exit |
| `workspaces`, `workspaces/[id]`, `credentials` | 4 Workspace |
| `tpp`, `open-banking`, `consents`, `regulatory-status` | 5 Open banking |
| `nps`, `ledger`, `liquidity`, `institutions` | 6 Payment rails |
| `dpi-journey`, `digital-id`, `digital-trust`, `registry` | 7 DPI |
| `observation`, `ml` | 8 RegLens / ML stand-in |
| `marketplace` | 9 Marketplace |
| `platform-admin`, `access-requests`, `audit`, `data` | 12 Operator |
| `tax` | 13 Revenue |
| `customs` | 14 Trade |
| `e-invoicing` | 15 Invoice |
| `framework-register` | 16 Custody |
| `legal-basis` | 17 Evidence of law |
| `atm`, `dispute`, `risk`, `policy`, `namqr`, `dlt`, `tokenisation`, `economics`, `infrastructure`, `nps-roadmap`, `notifications` | Supporting rails / ops (see screen↔service map) |

Marketing, nine routes since 2026-11-10: `/`, `/sandbox`, `/how-it-works`, `/sandbox/workspaces`, `/for/innovators`, `/for/supervisors`, `/reglens`, `/about`, `/apply`. The other routes of the earlier 16-page site redirect (section 9a); the older route tables below are history.

Wireframe structure for revenue/custody screens: §3a (layout only; flows live here).

### Browser verification of every route

<!-- route-matrix:start -->
43 of 43 routes width-sweep verified; 9 of 43 disposition A (named journey completes the job). Sweep: every width with no issue. A: a named journey in `apps/web/live/`.

| Route | Disposition | Browser test |
|---|---|---|
| `/` | B_api_wired | verified (apps/web/live/console-route-sweep.live.test.ts) |
| `/access-requests` | B_journey_partial | verified (apps/web/live/console-route-sweep.live.test.ts) |
| `/apply` | A_journey_complete | verified (apps/web/live/console-route-sweep.live.test.ts) |
| `/atm` | B_api_wired | verified (apps/web/live/console-route-sweep.live.test.ts) |
| `/audit` | A_journey_complete | verified (apps/web/live/console-route-sweep.live.test.ts) |
| `/capabilities` | B_api_wired | verified (apps/web/live/console-route-sweep.live.test.ts) |
| `/consents` | A_journey_complete | verified (apps/web/live/console-route-sweep.live.test.ts) |
| `/credentials` | B_api_wired | verified (apps/web/live/console-route-sweep.live.test.ts) |
| `/customs` | B_api_wired | verified (apps/web/live/console-route-sweep.live.test.ts) |
| `/data` | B_journey_partial | verified (apps/web/live/console-route-sweep.live.test.ts) |
| `/digital-id` | B_api_wired | verified (apps/web/live/console-route-sweep.live.test.ts) |
| `/digital-trust` | B_journey_partial | verified (apps/web/live/console-route-sweep.live.test.ts) |
| `/dispute` | B_api_wired | verified (apps/web/live/console-route-sweep.live.test.ts) |
| `/dlt` | B_api_wired | verified (apps/web/live/console-route-sweep.live.test.ts) |
| `/dpi-journey` | B_api_wired | verified (apps/web/live/console-route-sweep.live.test.ts) |
| `/e-invoicing` | B_api_wired | verified (apps/web/live/console-route-sweep.live.test.ts) |
| `/economics` | B_api_wired | verified (apps/web/live/console-route-sweep.live.test.ts) |
| `/framework-register` | B_journey_partial | verified (apps/web/live/console-route-sweep.live.test.ts) |
| `/infrastructure` | B_api_wired | verified (apps/web/live/console-route-sweep.live.test.ts) |
| `/innovator-profile` | A_journey_complete | verified (apps/web/live/console-route-sweep.live.test.ts) |
| `/institutions` | B_journey_partial | verified (apps/web/live/console-route-sweep.live.test.ts) |
| `/ledger` | B_journey_partial | verified (apps/web/live/console-route-sweep.live.test.ts) |
| `/legal-basis` | C_ui_only_or_static | verified (apps/web/live/console-route-sweep.live.test.ts) |
| `/lifecycle` | A_journey_complete | verified (apps/web/live/console-route-sweep.live.test.ts) |
| `/liquidity` | B_journey_partial | verified (apps/web/live/console-route-sweep.live.test.ts) |
| `/marketplace` | B_journey_partial | verified (apps/web/live/console-route-sweep.live.test.ts) |
| `/ml` | B_api_wired | verified (apps/web/live/console-route-sweep.live.test.ts) |
| `/namqr` | B_api_wired | verified (apps/web/live/console-route-sweep.live.test.ts) |
| `/notifications` | B_journey_partial | verified (apps/web/live/console-route-sweep.live.test.ts) |
| `/nps` | B_api_wired | verified (apps/web/live/console-route-sweep.live.test.ts) |
| `/nps-roadmap` | B_api_wired | verified (apps/web/live/console-route-sweep.live.test.ts) |
| `/observation` | A_journey_complete | verified (apps/web/live/console-route-sweep.live.test.ts) |
| `/open-banking` | B_journey_partial | verified (apps/web/live/console-route-sweep.live.test.ts) |
| `/platform-admin` | A_journey_complete | verified (apps/web/live/console-route-sweep.live.test.ts) |
| `/policy` | B_api_wired | verified (apps/web/live/console-route-sweep.live.test.ts) |
| `/registry` | B_journey_partial | verified (apps/web/live/console-route-sweep.live.test.ts) |
| `/regulatory-status` | B_api_wired | verified (apps/web/live/console-route-sweep.live.test.ts) |
| `/risk` | B_journey_partial | verified (apps/web/live/console-route-sweep.live.test.ts) |
| `/tax` | B_api_wired | verified (apps/web/live/console-route-sweep.live.test.ts) |
| `/tokenisation` | B_api_wired | verified (apps/web/live/console-route-sweep.live.test.ts) |
| `/tpp` | B_journey_partial | verified (apps/web/live/console-route-sweep.live.test.ts) |
| `/workspaces` | A_journey_complete | verified (apps/web/live/console-route-sweep.live.test.ts) |
| `/workspaces/[id]` | A_journey_complete | verified (apps/web/live/console-route-sweep.live.test.ts) |
<!-- route-matrix:end -->

## 3a. Wireframes and screen specifications

The console is built, so the wireframe of record is the screen itself. This section records layout structure for revenue and custody screens added 2026-11-04. Every console screen shares the same shell: persona switcher and grouped navigation, breadcrumb and page header, then panels. Visual tokens: `docs/DESIGN_SYSTEM.md`.

### Revenue and custody screens (`apps/web/app/(console)/`)

```
Page header (title, one-sentence description)
[ Callout: Simulation. Nothing here connects to NamRA, ITAS or ASYCUDA. ]   (tax, customs, e-invoicing)
[ KPI ][ KPI ][ KPI ][ KPI ]
Table: primary records
Table: secondary records
Table: tertiary records
Panel: Legal basis  -> Act sections for this service, read live from the register
```

| Screen | KPIs | Tables | Empty state |
|---|---|---|---|
| `/tax` | Registered taxpayers, electronic filers, on-time filing, on-time payment | Taxpayers, returns, assessments, plan targets | "No rows" |
| `/customs` | Declarations, border posts with releases, Walvis Bay reference minutes | Declarations, release times | "No rows" |
| `/e-invoicing` | Documents, reported, rejected | Documents | "No rows" |
| `/framework-register` | Versions, adoptions, change requests | Versions, change requests | "No supervisor has adopted any part of the framework." |
| `/legal-basis` | Capabilities, services covered | Capability, status, services; one panel per capability with its sections | none (always has rows) |
| `/capabilities` | none | Module, class, what it is, owning service; a boundary note that a class is a description and not an approval | "No module is registered" |

Rules: no emoji, strings in `apps/web/lib/copy.ts`, primitives from `apps/web/components/ui.tsx`, tokens from `brand/tokens.css`, one blue accent. Accessibility is checked on the rendered pages by `guard:a11y`.


## 4. Screen ↔ service map

Product app (`apps/web`). Each route names the schema/table(s) and owning service (HTTP via gateway `UPSTREAM_*` — no cross-service table reads).

| Route | Job | Schema / owning service |
|---|---|---|
| `/` | Persona home + gateway health | No dedicated schema — aggregates service health only |
| `/apply` | Create sandbox application | `sandbox_applications` (`sandbox-lifecycle-service`) |
| `/innovator-profile` | Legal-form profile (G-056); required before SUBMITTED | `innovator_profile` (`identity-service`) |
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
| `/tax` | Synthetic taxpayers, returns, assessments, plan KPIs beside targets, with the legal-basis panel | `tax_*`, `taxpayers` (`tax-administration-service`) |
| `/customs` | Declarations, release times by border post, trade verification results | `customs_*`, `trade_verification_events` (`customs-service`) |
| `/e-invoicing` | Tax invoices, credit notes and debit notes against Schedule VI of the Value-Added Tax Act 2000 | `einvoice_*` (`e-invoicing-service`) |
| `/framework-register` | Custodian register: versions, adoptions, change requests | `framework_*` (`framework-register-service`) |
| `/legal-basis` | Every capability and service with its Electronic Transactions Act sections | `type_definition` domain `electronic_transaction_basis` |
| `/capabilities` | How real each named module is: simulated service, fixed demonstration, planned, not implemented; the five stand-in module pages (`/dlt`, `/ml`, `/tokenisation`, `/atm`, `/infrastructure`) show the same class in a note under their title | `capability_register_entries` and its status log, read through `GET /regulators/capability-register` (`regulator-workflow-service`); classes are `type_definition` domain `capability_class` |

## 5. Cross-cutting rules

- **Synthetic only** — no production PII or live banking rails.
- **Sign-in** — the console renders only after the gateway confirms a session. Anonymous visitors see the sign-in form on whatever URL they opened; privileged roles then verify MFA (set up an authenticator on first use); a sensitive action that needs a fresh code opens a dialog and runs once the code is confirmed. Sign-out revokes the session. The persona switcher exists only in a demo-flag build (`docs/SECURITY.md` section 12).
- **Route boundaries** — every console route has a loading state and an error boundary inside the shell, so navigation and sign-out stay usable when one view fails. Dialogs move focus in, close on Escape, keep Tab inside and return focus to the control that opened them.
- **Platform never decides** — regulator decisions need a named person, instrument, and fresh MFA where required.
- **Exit is not a licence** — certificates and packs are evidence only.
- **Workspace idle** — READY shells POST `/workspaces/:id/touch`; warn at `idle_warned_at` or ≤20% idle budget remaining; abandon on full timeout.
- **Fault injection** — Playground Callout when response carries `error_behavior` / fault `error`; Load fault preset uses first bank account with `error_behavior`.
- **MFA step-up** — regulator publish/decide and break-glass paths refuse without fresh MFA.
- **Copy** — no emoji; banned hedging words per writing rules when editing `lib/copy`.

## 6. Flows

### 0. Innovator profile

**Actor:** INNOVATOR_USER. **Surfaces:** console `/innovator-profile`; soft Callout on `/workspaces` and `/workspaces/[id]`.

**Steps**
1. Open innovator profile; choose legal form (individual, startup, registered company)
2. Save contact and registration fields; status becomes ACTIVE
3. Soft warn on workspaces if missing or not ACTIVE (provision still allowed)
4. Lifecycle transition to SUBMITTED fails closed without ACTIVE profile

- **Success state:** Profile ACTIVE; submit unblocked for the profile gate.
- **Loading state:** Form skeleton while loading.
- **Empty state:** Empty form on 404 (no profile yet).
- **Error state:** Validation and save failures keep prior values.
- **Permission boundary:** Own organisation; OWNER for PUT.
- **Data written:** `innovator_profile`, `innovator_profile_status_log`.
- **Audit events:** innovator_profile.saved (identity-service).

**Acceptance criteria**
- 404 then ACTIVE path works
- SUBMITTED returns `innovator_profile_required` without ACTIVE
- Demo innovator organisation is seeded with an ACTIVE profile

**Shipped:** Yes — routes + migrations `0173`/`0174`; identity and lifecycle tests.


### 1. Innovator application

**Actor:** INNOVATOR_USER. **Surfaces:** marketing /apply, console /apply, /lifecycle.

**Steps**
1. Read eligibility and requirements (marketing `/how-it-works#eligibility` and `/apply`)
2. Sign in; complete innovator profile (flow 0) until ACTIVE
3. Create a draft application (title, form payload)
4. Provide each requirement as evidence (source URI and file hash)
5. Submit (refused without ACTIVE profile); SLA clock starts
6. Respond to information requests
7. See status, regulator assignments and the decision

- **Success state:** Application shows SUBMITTED then UNDER_REVIEW with the assigned supervisors.
- **Loading state:** Skeleton form and checklist while loading.
- **Empty state:** No applications yet: explain the process and offer Start application.
- **Error state:** Validation errors per field; save failure keeps the draft; expired session returns to sign-in without losing input.
- **Permission boundary:** Own organisation only; INNOVATOR_USER; cannot see regulator notes or other applicants.
- **Data written:** sandbox_applications, sandbox_application_status_log, sandbox_application_items, evidence_items, eligibility_snapshot_events.
- **Audit events:** application.created, application.submitted, evidence.submitted.

**Acceptance criteria**
- Draft saves and reloads identical
- Submit is refused with a missing required item
- Another organisation's application returns 403 or 404
- Status log has one row per transition

### 2. Regulator review

**Actor:** REGULATOR. **Surfaces:** console /lifecycle, /observation.

**Steps**
1. Open the queue of applications assigned to my supervisor
2. Read application, evidence and eligibility score (a score, not a decision)
3. Request information or record a decision citing the instrument
4. Re-authenticate with MFA to confirm a decision
5. Assign or change the track (regulator only)

- **Success state:** Decision event recorded with the named person, instrument and MFA time.
- **Loading state:** Queue skeleton with SLA indicators.
- **Empty state:** Nothing assigned: show the filter and SLA settings.
- **Error state:** MFA step-up required; stale session; instrument missing blocks save.
- **Permission boundary:** REGULATOR organisation only for its assigned applications; decision needs fresh MFA; the platform never decides.
- **Data written:** regulator_decision_events, track_assignment_events, application_regulator_review_log, sandbox_application_status_log.
- **Audit events:** regulator.decision, track.assigned.

**Acceptance criteria**
- A non-regulator cannot assign a track
- A decision without an instrument is refused
- A decision without fresh MFA is refused
- The decision event names a person

### 3. Multi-supervisor

**Actor:** REGULATOR (BoN, NAMFISA, CRAN). **Surfaces:** console /lifecycle, /observation.

**Steps**
1. Application is assigned to BoN and NAMFISA by default; CRAN added when postal, USSD, ICT or MoU rails apply
2. Each supervisor reviews independently
3. Deck shows each supervisor's status side by side
4. MoU topics linked where two supervisors overlap
5. Combined outcome is shown; no supervisor sees another's private notes

- **Success state:** Every assigned supervisor has its own recorded decision; no merged verdict is invented.
- **Loading state:** Per-supervisor skeleton cards.
- **Empty state:** Single-supervisor application shows one card.
- **Error state:** One supervisor unreachable: others unaffected; stale MoU shows a warning.
- **Permission boundary:** Each supervisor sees its own notes and the shared application.
- **Data written:** application_regulators, regulator_mou, regulator_mou_commitments, regulator_decision_events.
- **Audit events:** application.regulator_assigned, regulator.decision.

**Acceptance criteria**
- Two supervisors can record different decisions
- Neither can edit the other's review
- CRAN assignment is possible but not default

### 4. Workspace

**Actor:** INNOVATOR_USER. **Surfaces:** console `/workspaces` (list), `/workspaces/[id]` (shell), `/credentials`.

**Steps**
1. Provision a workspace (bound to an organisation and optional `application_id` from lifecycle)
2. Wait for PROVISIONING → READY, set by the service when the editor's healthcheck passes; open the detail shell
3. Use the four-mode rail: **VDI · Code · Notebook · Playground**
4. Code embeds code-server + ttyd when `container_id` / `terminal_endpoint_url` present; Notebook embeds JupyterLab when `notebook_container_id` set (else ml-sandbox credit-risk-basic stand-in). Each pane loads a one-time ticket URL from `POST /workspaces/:id/app-session` on its own app host; "Open in a new tab" does the same in a top-level tab
5. Playground hits live gateway endpoints; fault preset / fault Callout when `error_behavior` is present (J164)
6. Call sandbox APIs from inside the workspace with `SANDBOX_API_URL` and the workspace's own `SANDBOX_API_KEY` (issued at provision, revoked on destroy), through the egress proxy; more scoped keys come from `/credentials`
7. Touch heartbeat while READY; idle warn (J165) and ABANDONED with compute stopped by the in-service idle sweep; suspend, reset, destroy, or emergency stop

- **Success state:** READY with real endpoints when compute succeeds; honest empty states when not.
- **Loading state:** Provisioning progress with state.
- **Empty state:** No workspaces: explain provision and dataset bundles.
- **Error state:** Provision failure; idle abandon; missing compute shows no fake Jupyter/terminal.
- **Permission boundary:** Workspace bound to one organisation; egress is default-deny; credentials scoped to the workspace.
- **Data written:** workspaces (+ terminal/notebook URL columns), workspace_status_log, workspace_usage_event, egress_decision_log, workspace_reset_events, api_keys.
- **Audit events:** workspace.provisioned, workspace.reset, egress.decision, workspace.touch.

**Acceptance criteria**
- Non-allow-listed egress is denied and logged
- Idle abandon path runs
- Credentials expire
- No fake Jupyter/terminal without compute
- Detail route exposes VDI · Code · Notebook · Playground

**Shipped:** Detail route, 4-mode rail, touch/idle, fault signal, migration `0175`, workspace-ide image build path.


### 5. Open banking test

**Actor:** INNOVATOR_USER (third-party provider). **Surfaces:** console /tpp, /consents, marketing /open-banking.

**Steps**
1. Register a client (TPP) and see its regulatory status
2. Start OAuth/OIDC authorisation with PKCE
3. Resource owner grants consent for scopes
4. Call AIS for accounts, balances, transactions
5. Initiate a payment (PIS) after CoP and CoF checks
6. Revoke consent

- **Success state:** Tokens issued, AIS returns synthetic data, payment order accepted.
- **Loading state:** Request spinner with trace id.
- **Empty state:** No consents yet: show the test script.
- **Error state:** Unauthorised TPP, expired consent, simulated bank fault with the fault code.
- **Permission boundary:** Client sees only data under a granted, unexpired consent for its scopes.
- **Data written:** oauth_clients, oauth_*, consent_records, consent_status_log, ais_access_events, payment_quotes, payment_orders.
- **Audit events:** consent.granted, consent.revoked, payment.accepted.

**Acceptance criteria**
- Expired or revoked consent returns 401
- AIS without consent returns 403
- Payment replays with the same idempotency key return the first response

### 6. Payment rail test

**Actor:** INNOVATOR_USER or BANK_OPS. **Surfaces:** console /ledger, /liquidity.

**Steps**
1. Create a payment order
2. Follow it through IPS, Namclear batch, NISS settlement or SADC-RTGS
3. Watch status log entries accepted, cleared, settled
4. See the ledger journal and the reconciliation result
5. Review breaks

- **Success state:** Order reaches settled and a reconciliation row matches.
- **Loading state:** Timeline skeleton.
- **Empty state:** No orders: link to create one.
- **Error state:** Rejected, failed or TCIB-required states show the reason; reconciliation break shows both sides.
- **Permission boundary:** Own organisation's orders; rail operators see participant views.
- **Data written:** payment_orders, ips_*, namclear_*, niss_*, sadc_rtgs_*, ledger_journals, ledger_postings, reconciliation_runs, reconciliation_breaks.
- **Audit events:** payment.status_changed, ledger.posted, reconciliation.break.

**Acceptance criteria**
- Journal debits equal credits
- Every money row has a balance snapshot
- A failed settlement leaves a reversal row, not an edit

### 7. DPI identity and consent

**Actor:** INNOVATOR_USER, resource owner (synthetic). **Surfaces:** console /digital-id, /dpi-journey, /digital-trust.

**Steps**
1. Submit an identity verification request
2. NPRS simulator returns an identity state
3. Proof-of-life check against a template hash
4. Resource owner grants data-share consent
5. Sign a document with a simulated certificate; verify the signature

- **Success state:** Verification VERIFIED, consent GRANTED, signature VERIFIED.
- **Loading state:** Step indicators.
- **Empty state:** No requests: explain the journey.
- **Error state:** FAILED, STALE, DECEASED, DISPUTED states are shown with their meaning.
- **Permission boundary:** Only synthetic subjects; hashes only, no raw identifier or biometric.
- **Data written:** id_verification_requests, nprs_identity_records, nprs_match_events, proof_of_life_checks, consent_records, electronic_signatures, digital_certificates.
- **Audit events:** identity.verified, consent.granted, signature.verified.

**Acceptance criteria**
- A DECEASED subject cannot be verified
- No raw biometric field exists
- Consent revocation blocks later shares

### 8. RegLens sludge review

**Actor:** REGULATOR (reviewer). **Surfaces:** console /observation, marketing /reglens.

**Steps**
1. Start a run with a query and mode
2. System detects findings and validates citations against corpus chunks
3. Reviewer reads each finding with its citations
4. Approve, reject or request refinement with a reason (MFA)
5. Publish an approved finding under a named approver

- **Success state:** Finding PUBLISHED with approver, MFA time and citations.
- **Loading state:** Run progress with counts.
- **Empty state:** No findings: show the run settings.
- **Error state:** Citation not found blocks validation; refinement loops back.
- **Permission boundary:** REGULATOR or PLATFORM_ADMIN; reviewers are people, never services; nothing publishes without APPROVED.
- **Data written:** reglens_runs, reglens_findings, reglens_finding_status_log, reglens_finding_citation_events, reglens_review_events, reglens_publication_events.
- **Audit events:** reglens.reviewed, reglens.published.

**Acceptance criteria**
- A service token cannot approve
- Publishing without an approved review is refused
- Restarting the service keeps findings pending review

### 9. Marketplace vendor

**Actor:** Vendor organisation. **Surfaces:** console /marketplace.

**Steps**
1. Create a listing with an OpenAPI URL
2. Platform validates the OpenAPI and runs conformance
3. Publish the listing
4. A bank or innovator invites the vendor to an evaluation
5. Scorecard is completed and finalised

- **Success state:** Listing PUBLISHED with validation and conformance results; scorecard FINAL.
- **Loading state:** Validation progress.
- **Empty state:** No listings: explain the fee schedule.
- **Error state:** Unreachable or invalid OpenAPI shows the validator output.
- **Permission boundary:** Vendor edits own listing; evaluators see published listings.
- **Data written:** marketplace_listings, listing_openapi_validations, listing_conformance_results, evaluation_invites, vendor_scorecards, marketplace_listing_invoices.
- **Audit events:** listing.published, evaluation.completed.

**Acceptance criteria**
- Invalid OpenAPI cannot publish
- Scorecard FINAL is immutable
- Invoice amounts carry currency

### 10. Evidence pack

**Actor:** INNOVATOR_USER, REGULATOR. **Surfaces:** console /lifecycle.

**Steps**
1. Assemble evidence items, reports and test results
2. Submit the pack
3. Regulator reviews and approves or returns it
4. Pack integrity hash is recorded

- **Success state:** Pack APPROVED with a content hash.
- **Loading state:** Item list skeleton.
- **Empty state:** No items: link to requirements.
- **Error state:** Missing items block submission; hash mismatch is flagged.
- **Permission boundary:** Pack visible to the applicant and assigned supervisors.
- **Data written:** evidence_packs, evidence_pack_items, evidence_pack_status_log, evidence_items.
- **Audit events:** evidence_pack.submitted, evidence_pack.approved.

**Acceptance criteria**
- Changing an item after approval creates a new version
- Hash recomputes to the stored value

### 11. Exit

**Actor:** REGULATOR, INNOVATOR_USER. **Surfaces:** console /lifecycle.

**Steps**
1. Final report accepted
2. Regulator issues an exit certificate with an onward path
3. Exit pack artifacts are stored
4. Participant sees the outcome

- **Success state:** Exit certificate ISSUED with onward path; never described as a licence.
- **Loading state:** Certificate skeleton.
- **Empty state:** Not exited: show remaining steps.
- **Error state:** Rejected exit shows the reason code and notes.
- **Permission boundary:** Issued by the supervisor; read by the applicant.
- **Data written:** sandbox_exit_certificates, sandbox_exit_certificate_status_log, exit_pack_artifacts, regulator_decision_events.
- **Audit events:** exit.issued.

**Acceptance criteria**
- Copy never says licensed or approved to operate
- A certificate can be revoked with a reason

### 12. Operator and admin

**Actor:** PLATFORM_ADMIN. **Surfaces:** console /platform-admin, /access-requests, /audit, /data.

**Steps**
1. Create organisations and users; enrol MFA
2. Approve access requests and break-glass grants with a second person
3. Read the audit trail and anchor the chain
4. Handle data requests and disposition tasks
5. Review incidents and the capability register

- **Success state:** Change recorded with actor, reason and audit event.
- **Loading state:** Table skeletons.
- **Empty state:** No items: show the empty-state guidance.
- **Error state:** Denied by policy, MFA required, break-glass expired.
- **Permission boundary:** PLATFORM_ADMIN with MFA; break-glass is time-bound and logged.
- **Data written:** organizations, users, access_grants, audit_events, data_requests, disposition_tasks, incidents, capability_register_entries.
- **Audit events:** org.created, grant.decided, data_request.completed.

**Acceptance criteria**
- Break-glass expires on time
- Audit rows cannot be updated or deleted by the application role

### 13. Revenue (tax)

**Actor:** Taxpayer / tax authority (simulation). **Surfaces:** console `/tax`.

**Steps**
1. Register taxpayer
2. File return
3. Assessment
4. Payment / refund or amnesty
5. Clearance

- **Success state:** Return filed and assessment recorded under synthetic taxpayer.
- **Loading state:** Table skeletons.
- **Empty state:** "No rows".
- **Error state:** Simulation Callout always visible; save failures keep prior values.
- **Permission boundary:** Org-scoped simulation; no live NamRA/ITAS connection.
- **Data written:** `tax_*`, `taxpayers` (`tax-administration-service`).
- **Audit events:** tax return and assessment events per service.

**Acceptance criteria**
- Simulation Callout present; legal-basis panel loads for the tax capability
- Empty tables show "No rows"

**Shipped:** Console `/tax` live (layout in §3a).

### 14. Trade (customs)

**Actor:** Trader, customs, bank (simulation). **Surfaces:** console `/customs`.

**Steps**
1. Declaration with consignment reference
2. Duties
3. Release
4. Check against bank payment (`bank-simulator-service`)

- **Success state:** Declaration released with verification result.
- **Loading state:** Table skeletons.
- **Empty state:** "No rows".
- **Error state:** Simulation Callout always visible.
- **Permission boundary:** Org-scoped simulation; no live ASYCUDA.
- **Data written:** `customs_*`, `trade_verification_events` (`customs-service`).
- **Audit events:** customs declaration and release events per service.

**Acceptance criteria**
- Simulation Callout present; legal-basis panel loads

**Shipped:** Console `/customs` live.

### 15. Invoice (e-invoicing)

**Actor:** Supplier (simulation). **Surfaces:** console `/e-invoicing`.

**Steps**
1. Issue tax invoice / credit / debit note (Schedule VI)
2. Report
3. Output tax summary

- **Success state:** Document reported or rejected with reason.
- **Loading state:** Table skeletons.
- **Empty state:** "No rows".
- **Error state:** Simulation Callout always visible.
- **Permission boundary:** Org-scoped simulation.
- **Data written:** `einvoice_*` (`e-invoicing-service`).
- **Audit events:** einvoice issue/report events per service.

**Acceptance criteria**
- Simulation Callout present; Schedule VI document types only

**Shipped:** Console `/e-invoicing` live.

### 16. Framework custody

**Actor:** Supervisor, custodian. **Surfaces:** console `/framework-register`.

**Steps**
1. Propose framework change
2. Each touched supervisor reviews
3. Custodian decides

- **Success state:** Change request decided; register version recorded.
- **Loading state:** Table skeletons.
- **Empty state:** "No supervisor has adopted any part of the framework."
- **Error state:** Non-custodian cannot decide.
- **Permission boundary:** CUSTODIAN_OFFICER decides; supervisors review only their touch; custodian sees no application data.
- **Data written:** `framework_*` (`framework-register-service`).
- **Audit events:** framework change propose/review/decide.

**Acceptance criteria**
- Custodian cannot see application data; empty state copy when no adoptions

**Shipped:** Console `/framework-register` live.

### 17. Legal-basis evidence

**Actor:** Anyone authenticated for the console. **Surfaces:** console `/legal-basis`.

**Steps**
1. Open capability
2. Read Act sections grounding that capability (live register)

- **Success state:** Capability shows ETA sections and covered services.
- **Loading state:** Panel skeletons.
- **Empty state:** none (register always has rows).
- **Error state:** Missing register fails closed in CI (`guard:legal-basis`).
- **Permission boundary:** Read for authenticated console users.
- **Data written:** none (reads `type_definition` domain `electronic_transaction_basis`).
- **Audit events:** none required for read.

**Acceptance criteria**
- Every capability that needs a legal basis has sections; `guard:legal-basis` enforces in CI

**Shipped:** Console `/legal-basis`; `guard:legal-basis` in CI.


## 7. Marketing → console handoffs

| Marketing | Console landing |
|---|---|
| `/apply` bridge | `/apply` |
| `/for/innovators` CTA | `/innovator-profile` or `/apply` |
| `/for/banks` | `/marketplace` |
| `/for/regulators` | `/lifecycle` / `/observation` |
| `/for/vendors` | `/marketplace` |
| `/open-banking` | `/tpp` or `/open-banking` |
| `/reglens` | `/observation` |

Handoff must not force re-reading thesis already on marketing; console continues the same job.

## 8. Out of scope (not APP_FLOW)

- Full JupyterHub multi-tenant / GPU tier (PRD future)
- Visual tokens, component inventory, nav chrome → `DESIGN_SYSTEM.md`
- Service ownership and HTTP boundaries → `ARCHITECTURE.md`
- Table DDL → `DATABASE.md`
- Institution crawl corpus → `docs/institutions/`
- Architecture compose diagrams → `docs/ARCHITECTURE.md` §15
- Component use counts → `docs/DESIGN_SYSTEM.md` §2.4

## 9. Marketing brief

National workbench marketing (replaced 2026-11-10). Public site: `apps/marketing` on `:3101`.

Direction: a place where important things can be tested — practical for an innovator, credible for a supervisor, honest about simulation. Product UI remains the Governed Workbench; marketing is the editorial counterpart.

Home headline locked: **Test ideas. Build evidence.** Global boundary: *Simulation only. Evidence is not a licence.*

### 9a. Presentation contract (2026-11-10 national workbench)

**Routes (nine):** `/`, `/sandbox` (`#data`, `#open-banking`, `#payments`, `#marketplace`), `/how-it-works` (`#eligibility`), `/sandbox/workspaces`, `/for/innovators` (`#banks`, `#vendors`), `/for/supervisors` (`#shared-layer`), `/reglens` (`#review`), `/about`, `/apply`.

**308 redirects** (`apps/marketing/next.config.js`, path-only Location — Next.js does not keep `#` fragments on 308): `/sandbox/data|open-banking|payments` → `/sandbox`, `/eligibility` → `/how-it-works`, `/for/institutions|vendors` → `/for/innovators`, `/partners` → `/for/supervisors`, `/workspaces` → `/sandbox/workspaces`, `/who-its-for` → `/for/innovators`. Section ids remain for in-app links.

**Lockup:** parent wordmark `brand/buffr-wordmark.png` (reversed on dark) plus live text "Sandbox" in a **horizontal** row (`brand/lockup.css`, `BrandLockup`). No `< sandbox >` tagline, no concept-board marks, no recreated wordmark font.

**Layout:** light editorial surface (`--buffr-surface`). Hero is copy plus ProductExhibit (5/7 on desktop, copy first on mobile) — not a dark full-bleed backdrop. Section rhythm: editorial statement, product exhibit, test path, capability rows, audience panels, boundary callouts, closing action. At most one major dark band per long page (closing CTA).

**Components:** SiteHeader, MobileNavigation, PageHero, SectionHeading, ActionLink, ProductExhibit, TestPath, CapabilityRow, AudiencePanel, BoundaryCallout, Accordion, CTASection, SiteFooter — `apps/marketing/components/marketing/MarketingSite.tsx`.

**Imagery:** Prefer real synthetic product captures in `lib/shots.ts`. Until a capture exists, render a **labelled empty frame** (not an invented dashboard, not a dark hero-comp backdrop). Caption: *Example screen. Synthetic data, not a live national system.* Conceptual diagrams (TestPath, sandbox map, layers) are labelled Illustration. No "Recording coming" video placeholder. A real demo video is added only when a recording exists.

**About:** structured page (hero + founder story + three jobs + sandbox lessons + five-programme focus (FCA/MAS/ASIC/ADGM/HKMA domains, no fee or success-rate stats) + framework proposal + status + horizon + CTA). No Villager republication. Guard: `npm run about:check -w @buffrsandbox/marketing` after build.

**Apply:** prepare copy on `/apply`, then Continue to the application via `NEXT_PUBLIC_APP_URL/apply`. If unset, show the missing-destination message — do not invent a form or email.

**Copy:** `apps/marketing/lib/copy/pages.ts` and `chrome.ts`. Passes `npm run copy:check`. Voice: designed for / simulation / when provisioned. No adoption, pilot, partnership or endorsement claims.

**Fonts:** Outfit 600 headings, Inter body, JetBrains Mono data, self-hosted from `brand/fonts` (no font host).

**Guards after build:** `copy:check`, `richness:check` (every `<section>` in `<main>` has img/svg/figure), `about:check`.

Image provenance (assets the marketing chrome serves):

| File | Source | Date | Licence or consent | Checked for confidential data |
|---|---|---|---|---|
| `public/brand/buffr-wordmark.png` | Owner-supplied parent wordmark | 2026-11-10 | Owned by Buffr | Yes: wordmark only |
| `public/brand/buffr-wordmark-reversed.png` | Owner-supplied reversed wordmark | 2026-11-10 | Owned by Buffr | Yes: wordmark only |
| `public/brand/fonts/Outfit.woff2` | Brand family, lockup product-name text only | 2026-11-10 | OFL | Yes |

Product exhibit slots in `lib/shots.ts` are empty frames until synthetic console captures are added. Retired 2026-11-10 national-workbench pass: dark hero backdrop system (`lib/heroes.ts`), DemoFrame / "Recording coming", Villager About attach, vertical lockup descriptor stacking.

Capture procedure when a real console capture fills a shot: run the console against synthetic seed, clip the product area, export at 2x under 300 KB, set `src`/`width`/`height` on the shot, add a provenance row.

**Journeys and marketing→console handoffs:** [`docs/APP_FLOW.md`](APP_FLOW.md) (canonical). This file stays brand, positioning, and page copy contracts.

Sources we leaned on (patterns, not copy-paste):

| Source | Where | What we took |
|---|---|---|
| NayaOne crawl | `LifeCompass/crawl4AI-agent-v2/nayaone_full_crawl` (home, platform pages, regulators, FIs, vendors) | Audience split, pillar routes, problem-before-product, regulator-as-customer |
| TrueLayer docs | `crawl4AI-agent-v2/truelayer_docs/` (products intro, open banking, test payments, Console) | Product taxonomy, sandbox vs live, mock providers, consent roles |
| Buffr surfaces | `docs/DESIGN_SYSTEM.md` Section 3.5 (formerly `docs/sitemap.md`), `brand/tokens.css`, sandbox.buffr.ai hosts | Routes, tokens, production hosts |

### Platform canon (self-contained)

Buffr Sandbox is Namibia's shared digital sandbox stack: synthetic data, open banking (account information, payment initiation, confirmation of funds, confirmation of payee on unbundled gateway services), sandbox National Payment System infrastructure, channel playbooks, National Payment System 2030 ritual, regulatory economics monitor, NAMQR sandbox console (Bank of Namibia NAMQR integration path, not live national operator), distributed ledger / machine learning / tokenisation innovation consoles, governed workspaces, Observation Deck, marketplace, and Buffr RegLens (policy mode on the Deck).

**Engineering note for copy owners:** Product APIs are deliberately unbundled — do not describe "one open-banking microservice" in marketing; say reference AIS, PISP, and CoF on shared consent. Bank sample data and NAMQR debit legs travel over HTTP to bank-simulator-service; synthetic-data-service does not own `transactions`. Standing rule: `docs/ARCHITECTURE.md`.

Three supervisors share the story with equal weight.

Bank of Namibia (BoN) covers payments, banking, FinTech Innovations, and PSD posture. BoN runs registry and waiver-style process. BoN does not run digital sandbox infrastructure.

NAMFISA covers NBFIs and a seven-stage guidance-note sandbox process (2024 microlending cohort). NAMFISA does not run digital sandbox infrastructure.

CRAN covers telecom, broadcast, postal, and spectrum under Communications Act 8 of 2009. An ICT-sector sandbox sits in ISBP 2026-2030 plans. CRAN does not run digital sandbox infrastructure yet. The Act has no "sandbox" section. Sandbox work for CRAN is policy under the Act mandate.

Default product assignment puts BoN and NAMFISA on typical applications. CRAN joins when postal, USSD, ICT, or MoU-sludge rails apply (seed `0021`, REGULATOR orgs `0022`). MoUs: BoN and CRAN on 6 Dec 2024. NAMFISA and CRAN on 27 Nov 2023.

Build now. Do not wait for any supervisor to commission a stack or finish ICT policy. Exit evidence never auto-licences. Buffr RegLens (HITL plus citations) differentiates the Deck for supervisors. Workspace `../reglens` is port-source only, not a sibling product.

Marketing non-goals: never imply Buffr issues licences. Never claim the Bank of Namibia, NAMFISA, or Communications Regulatory Authority of Namibia already operate digital sandbox infrastructure. Never demote the Communications Regulatory Authority to a footnote. Never rebrand NamPost as Buffr. No emoji in UI copy. No abbreviations in customer-facing pages except standard proper names (NAMQR, Namclear). Apply humanizer voice (`.claude/skills/humanizer/SKILL.md`). Keep the logo alone (no extra `< sandbox >` tagline).

Supervisor naming rule: always name Bank of Namibia (BoN), NAMFISA, and CRAN in the shared-infra story. Product defaults for assignment stay an assignment detail. They do not excuse leaving CRAN off Home, Partners, Eligibility, How it works, or `/for/regulators`.

### 1. What is live today

Shipped against this brief on 2026-08-28: Home below the fold, How it works, Eligibility, Partners, nested `/sandbox/*`, full `/for/*` (including `/for/regulators`), `/open-banking`, Resources without localhost, Apply / News / Success empty states, Audiences in nav, supervisors line in the footer. Refero-inspired token and layout polish landed next (pill CTAs, 12px controls, 16px panels, product shell first). Copy contracts in section 6 still bind the pages.


### 2. Positioning

One line: Buffr Sandbox is Namibia's shared **digital sandbox** (synthetic data, reference open banking, governed workspaces, Observation Deck). BoN, NAMFISA and CRAN keep the **regulatory sandbox** (admission, caps, exit, licence). Banks and innovators prove technical behaviour without production risk, and without each supervisor building a full digital stack alone.

#### Three supervisors

| Supervisor | Mandate (marketing face) | What they have today | How they show up on Buffr |
|---|---|---|---|
| BoN | Payments, banking, FinTech Innovations / open-banking posture | Registry / waiver-style process (FinTech Innovations Framework 2021/22, admitted-firms). No digital sandbox infrastructure. | Default `application_regulators` peer |
| NAMFISA | NBFIs (example: microlending cohorts) | Seven-stage guidance-note sandbox process (2024 microlending cohort). No digital sandbox infrastructure. | Default `application_regulators` peer |
| CRAN | Telecom, broadcast, postal, spectrum (Act 8 of 2009). ICT-sector sandbox planned under ISBP 2026-2030 | Policy and strategy for an ICT sandbox (governance, security, eligibility, exit still open before their pilot). Plans to learn from NAMFISA non-bank work. No digital sandbox infrastructure yet. | First-class `REGULATOR` tenant and marketing audience now. Seed `application_regulators` when postal / USSD / ICT / channel rails apply. Same Deck, caps, audit, exit evidence. Buffr does not wait for ICT policy to ship CRAN support. |

The BoN and CRAN MoU (6 Dec 2024) covers mobile money, USSD, open banking/finance, and ETA 2019. Treat the MoU as proof mandates already overlap. Use it to argue for shared infrastructure. Do not fold CRAN into BoN's story.

Default dual approval (BoN + NAMFISA) stays a seed detail for typical apps. CRAN is not deferred, gated, or "Phase later." Ship infrastructure and marketing for all three from the start. CRAN's ICT policy clock changes CRAN's process. It does not gate Buffr's roadmap.

#### Thesis pages must carry in full

Put these facts on Partners, How it works, and `/for/regulators` in the page body. Do not send readers to internal docs for the thesis.

- None of BoN, NAMFISA, or CRAN runs technical digital sandbox infrastructure today (synthetic data platform, live Observation Deck, mock ASPSP / open-banking reference stack, governed Test-in-Sandbox workspaces).
- What exists is regulatory process: NAMFISA seven-stage guidance note, BoN FinTech Innovations / admitted-firms, CRAN planned ICT sandbox policy under ISBP 2026-2030 and the Communications Act mandate.
- Mandates overlap: BoN and CRAN MoU (Dec 2024) on mobile money, USSD, open banking/finance, ETA 2019. NAMFISA and CRAN MoU (Nov 2023) on digital fintech, SIM, cyber, ETA. NAMFISA and BoN on payments/NBFI. NamPost postal (Chapter VII) plus banking / NPS licence. Three separate digital sandboxes would burn money and time.
- Buffr is the shared technical layer. Each of BoN, NAMFISA, and CRAN keeps independent decisions. Exit evidence is never an automatic licence (banking, NBFI, postal, telecom, or spectrum).
- Pattern peers elsewhere: FCA/NayaOne, MAS/APIX, ADGM Digital Lab, DIFC/DFSA tokenisation, ASIC ERS (process plus platform). Namibia has (or designs) process across three supervisors. Buffr is the platform half, built once, on Buffr's schedule.

#### What Buffr is not

- A rebrand of live `nampost_platform`
- A forms portal replacing NAMFISA's seven-stage casework, BoN's FinTech Innovations assessment, or CRAN licensing / future ICT sandbox process
- A licence factory
- Production PII
- A claim CRAN's ICT sandbox is already live technical infrastructure
- A programme waiting for BoN, NAMFISA, or CRAN to commission digital infrastructure before Buffr ships

### 3. Inspiration map

#### NayaOne (IA and narrative)

Borrow:

1. Vendor Evaluation Infrastructure idea: enterprises evaluate tech and lack infrastructure for it. Buffr version: banks, innovators, and supervisors evaluate innovation. Namibia lacks shared digital sandbox infrastructure.
3. Audience pages for banks, regulators, vendors, plus innovators (fintechs and TPPs) for Buffr.
4. NayaOne's find-test-validate-select funnel maps to Buffr Find to Evaluate to Governed testing to Scale.
5. Problem blocks before product: slow data access, slow vendor eval, no safe experiment space, demos unequal to real environments.
6. Regulator page definition of a digital sandbox (controlled evaluation, synthetic data, oversight). Rewrite for BoN, NAMFISA, and CRAN. Include ICT / postal / channel cases for CRAN next to payments/NBFI.

Ministries on the supervisors page: the invitation section lists MICT (proposed custodian of the framework text) and MoHSS (named in the working-group list) with the national coat of arms, background removed from the owner's supplied image. One emblem stands for both because neither ministry has a mark here. The mark does not imply endorsement, adoption or agreement, and no ministry relevance text beyond the framework wording is written. The same strip appears in the About share PDF with the acronym and full name under each mark.

Do not copy UK/FCA claims, customer logos, "selected by FCA" as Buffr's story, AI-sandbox / digital-assets as default homepage marketing before they are real product surfaces, or exact headlines and VEI trademark phrasing.

#### TrueLayer (developer and open banking clarity)

Borrow:

1. Product taxonomy: what each surface is for (Payments / Data / Console analogue maps to Buffr PISP / AIS / CoF unbundled reference stack, Synthetic Data API, App Console, Observation Deck).
2. Sandbox vs live as a hard boundary. Buffr: synthetic / workspace vs production banking rails. Never blur them.
3. Mock providers and test outcomes. Marketing should promise Namibian institution packs and fault-injection personas already in the PRD (timeout, consent-expired, rate-limit, and similar).
4. Roles glossary: PSU / ASPSP / AISP / PISP. Resources needs a short open-banking roles explainer for Namibia participants.
5. Quickstart path: Apply or invite, workspace, call AIS against synthetic, Deck sees caps.
6. Consent as first-class: CoF/AIS OAuth2 + PKCE on How it works and Resources.

Do not copy EU/UK licensing claims, TrueLayer Console UI, or merchant-account product story as Buffr's core pitch. Buffr's core is sandbox, supervision, and marketplace, not production PIS.

### 4. Audiences and primary CTAs

| Audience | Primary job | Primary CTA | Secondary CTA |
|---|---|---|---|
| Host (innovation / procurement) | Run vendor PoCs without touching core | Talk to Buffr / Request bank pack | Open marketplace |
| Innovator (fintech or TPP) | Prove AIS/CoF behaviour on Namibian synthetic rails | Apply to sandbox | Read eligibility |
| Regulator, BoN | Supervise payments / banking FinTech tests, caps, exit evidence | Request Observation Deck demo | Read `/for/regulators` (BoN section) |
| Regulator, NAMFISA | Supervise NBFI cohorts, seven-stage process on shared tech | Request Observation Deck demo | Read `/for/regulators` (NAMFISA section) |
| Regulator, CRAN | Supervise postal / USSD / ICT / channel cases on shared infra now. Their ICT sandbox policy matures onto the same platform. | Request Observation Deck demo / shared-infra partnership | Read `/for/regulators` (CRAN section) and Partners |
| Vendor | List APIs, get Test-in-Sandbox invites | List on marketplace | Join as vendor |
| Developer (cross-cutting) | Integrate against mock ASPSP and data API | docs.sandbox.buffr.ai | Open app console |

### 5. Information architecture (current)

Nine routes: `/`, `/sandbox`, `/how-it-works`, `/sandbox/workspaces`, `/for/innovators`, `/for/supervisors`, `/reglens`, `/about`, `/apply`. Nav and footer are one list (`apps/marketing/lib/copy/chrome.ts`). Retired routes redirect with 308 (section 9a). Page copy lives in `apps/marketing/lib/copy/pages.ts`; the honesty rules are in the `buffr-sandbox-honest-visuals` skill.

### 6. Page design

#### Governed Workbench (current canon)

Supersedes the sharp-2px Refero uplift (2026-09-16) and the earlier rounded pass (2026-08-28) as **active** design rules. Refero still informs progressive disclosure and few KPIs; it does not prescribe Sandbox regulatory copy or hex values.

| Pattern | Buffr token / UI |
|---|---|
| Soft surface layering | `--buffr-surface` `#F7F6F2`, `--buffr-sidebar`, `--buffr-surface-muted`, `--buffr-overlay` |
| Accent / ink | `--buffr-sandbox-blue` `#0029D6`, `--buffr-black` `#171D35` |
| Borders | `--buffr-border` decorative; `--buffr-control-border` for inputs |
| KPI / chart series | `--buffr-chart-1` to `4`. KPI cards are flat — no coloured top strips |
| Info / code / overlay | `--buffr-info` / `--buffr-info-soft`, `--buffr-code-bg` / `--buffr-code-fg`, `--buffr-overlay` |
| Panels | `--buffr-radius-panel` (~12px), `--buffr-shadow-sm` / `--buffr-shadow-md` |
| Controls | `--buffr-radius` (~8px) on inputs, buttons |
| Status chips | `--buffr-radius-pill` allowed for badges only |
| Workspace editor | Dark `--workspace-*` exception; IDE/VDI = same code-server; Console = integrated terminal; Notebook stand-in ≠ full Jupyter |
| Motion | `--buffr-ease` on hover and tab transitions |

Do not ship Refero or third-party screenshot assets into marketing `public/`.

### 8. Visual and motion

Tokens from `brand/tokens.css` (Governed Workbench). Avoid purple-gradient and cream-serif AI defaults. Hero: full-bleed product atmosphere (Deck UI, workspace, or data texture), not an inset card collage. Motion: two or three intentional moves (hero rise, section reveal, CTA hover). Tables and long regulator copy stay editorial width, not dashboard cards. Touch targets at least 44px. Controls ~8px (`--buffr-radius`); panels ~12px (`--buffr-radius-panel`); status chips may use `--buffr-radius-pill`.

### 9. Messaging do / don't

| Do | Don't |
|---|---|
| Process vs platform for BoN, NAMFISA, and CRAN | "We are the regulator" / name only BoN and NAMFISA in positioning |
| Shared infra for overlapping mandates (include BoN and CRAN MoU) | "Replace NAMFISA's seven stages" / "replace BoN's framework" / "replace CRAN licensing or ICT sandbox policy" |
| Exit with evidence usable by all assigned supervisors | "Licence on exit" (banking, NBFI, postal, telecom, or spectrum) |
| Synthetic Namibian bank products | "Real customer data" |
| CRAN as first-class shared-infra partner now, assign on apps when rails require it | Treat CRAN as an afterthought, wait for ICT sandbox policy, claim CRAN ICT sandbox is already live tech infra |
| Build platform on Buffr's roadmap for all three supervisors | "We'll add CRAN when their sandbox launches" / "blocked on BoN or NAMFISA digital programmes" |
| Mock ASPSP / AIS reference, MoU as coordination bridge | Claim production open banking already live nationwide, or claim MoU equals an existing digital sandbox |

### 10. Implementation phases

| Phase | Scope | Status |
|---|---|---|
| M0 | Approve this doc (IA A/B + headline) | Done 2026-08-28 |
| M1 | Home rewrite, nav/footer, How it works / Eligibility / Partners expansion | Done |
| M2 | `/sandbox` hub + deep pages + `/open-banking` | Done |
| M3 | `/for/*` audience pages with equal BoN / NAMFISA / CRAN on `/for/regulators` | Done |
| M4 | Apply bridge, News / Success empty states, docs host links | Done |
| M5 | Visual polish / motion / responsive QA (tokens, Refero-inspired shell, pill CTAs, rounded panels) | Done / iterate |

### 11. Living checklist

When you change scope or copy, update this brief in the same change.

1. Keep headline 1 unless you deliberately rewrite Home.
2. Keep nested `/sandbox/*` and `/for/*` depth.
3. Keep verbatim must-keep lines only when you mark them as must-keep in chat.
4. Innovation sandbox copy owners: **NAMQR** (`/namqr`) — NAMQR sandbox integration path with signed payload option; not live Bank of Namibia operator. **Distributed ledger** (`/dlt`). **Machine learning** (`/ml`). **Tokenisation** (`/tokenisation`). **Global Financial Innovation Network share records** on regulator-workflow-service. All are sandbox stand-ins. Ban phase-number labels and teaser-flag language. Spell out terms in customer copy; apply humanizer skill.
5. When unbundle, National Payment System sandbox rails, or economics copy changes, update this brief in the same change.

### 12. Traceability

| Brief section | Canon |
|---|---|
| Positioning / thesis (BoN + NAMFISA + CRAN) | This brief Platform canon + section 2. Extended sludge tables in `docs/DESIGN_SYSTEM.md` Section 4a (Regulator & Tenancy Model) |
| Routes today | `docs/DESIGN_SYSTEM.md` Section 3.5 (formerly `docs/sitemap.md`), `apps/marketing/app/**` |
| NayaOne patterns | Crawl pages listed in section 3 |
| TrueLayer patterns | `truelayer_docs/markdown/docs_introduction-to-truelayer-products.md`, `docs_what-is-open-banking.md`, `docs_test-payments-in-sandbox.md` |
| Brand | `brand/tokens.css`, `brand/lockup.css`, `brand/buffr-wordmark.png`, `brand/buffr-wordmark-reversed.png` |
| Refero design reference | `LifeCompass/crawl4AI-agent-v2/refero_sitemap_crawl/` |

## 10. EMTECH comparison flows

### 10.1 Digital Sandbox versus Regulatory Sandbox flow
A user selects a sandbox track. The system records track, cohort, and category. Testing and reporting steps follow the selected track. Exit and evidence packs are produced per track.

### 10.2 Supervisor 360-degree review flow
A supervisor opens the Observation Deck. The system shows market activity, risk assessment, and operational activity. The supervisor reviews applications, reports, and evidence. Decisions are recorded by named users.

### 10.3 Compliance task and reporting flow
A compliance user creates tasks and templates. Tasks move through status transitions. Reporting templates are used to submit regulatory reports. Audit events are recorded.

### 10.4 Digital cash and CBDC flow
A user creates a CBDC wallet. Token events are recorded. Wallet balances and treasury positions update in one transaction. Audit events are recorded.

### 10.5 Air-gapped workspace egress flow
A workspace is marked air-gapped. Egress requests are denied by default. Policy code decides exceptions. Decisions are logged.

### 10.6 Synthetic data generation flow
An operator runs generation. Demographic profiles and referential checks are stored. PII attestation runs. Results are recorded as audit events.

### 10.7 Data deletion workflow flow
A user requests deletion. The request moves through status transitions. Disposition tasks are created. Tombstones are recorded on completion.

### 10.8 Multi-supervisor MoU and cross-border evidence flow
A regulator records a MoU commitment. Cross-border evidence is recorded. Status transitions are tracked. Audit events are recorded.

### 10.9 eSignature and PKI flow
A user creates a signature. Certificate checks run through PKI service. Evidence checks confirm level and status. Audit events are recorded.
