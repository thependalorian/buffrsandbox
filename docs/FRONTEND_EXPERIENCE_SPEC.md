---
status: reference
owner: Product owner
last_reviewed: 2026-12-14
supersedes:
superseded_by:
---

# Buffr Sandbox — Frontend Experience & Implementation Specification

**Status:** Proposed product and frontend implementation baseline  
**Audience:** Product, design, frontend, backend, platform, security, QA and programme operations  
**Design authority:** Buffr Sandbox Interface Design Overview and the supplied Buffr brand tokens  
**Architecture dependency:** The production compute-plane target (DEC-35 / W19) and existing NestJS API contracts  
**Decision principle:** Build a calm, governed innovation workbench. Do not build a generic cloud control panel.

---

## 0. Executive product decision

Buffr Sandbox must be understandable to a participant who is not a cloud engineer and useful to a developer who needs real tooling. It must also provide reviewers and programme operators with a defensible record of what was proposed, authorised, tested and concluded.

The product is therefore four coordinated experiences on one governed platform:

1. **Public Sandbox** — learn, understand the programme and apply.
2. **Participant Workbench** — manage an application and experiment, collaborate, use approved tools, run tests and submit evidence.
3. **Institution & Oversight Console** — assess applications, monitor experiments, manage conditions, review evidence and make authorised decisions.
4. **Platform Operations Console** — manage compute, provisioning, isolation, egress and platform reliability.

The code-server and JupyterLab environments remain dedicated development surfaces. The Buffr workbench launches and contextualises them; it does not try to recreate an IDE or notebook editor inside the application.

### Experience principles

- **Purpose before metrics:** every screen answers “where am I, what matters, what can I do next?”
- **One primary action per context:** secondary actions sit in an overflow menu or contextual panel.
- **Progressive disclosure:** show the business task first and technical detail only when needed or authorised.
- **Business lifecycle is not infrastructure lifecycle:** application, experiment, workspace, test run and review each have their own state machine.
- **Governance is part of the workflow:** ownership, consent, conditions, evidence and audit history are visible where relevant.
- **No fake capability:** a button is only shown when the API operation exists and the user is authorised; a roadmap item is labelled Planned, not presented as live.
- **No role-based security in the browser:** the interface can hide unavailable actions, but every backend request independently authenticates and authorises the actor, tenant, resource and operation.
- **No infrastructure leakage:** participant-facing language must not expose Kubernetes, RuntimeClass, Kata, Cilium, node labels, service accounts or cluster credentials.
- **Calm density:** generous whitespace, a clear hierarchy, restrained borders and purposeful charts. Avoid a wall of KPI cards.

---

## 1. Product boundaries and audiences

### 1.1 Personas and jobs to be done

| Persona | Main job | Needs to see | Must not receive by default |
|---|---|---|---|
| Applicant | Understand requirements and submit a credible application | Programme guidance, application progress, required fields, submission receipt | Other applicants' data, infrastructure configuration |
| Participant owner | Deliver the approved experiment | Milestones, team, conditions, workspace, tests, evidence, decisions | Cross-institution information, platform secrets |
| Participant builder | Implement and validate the experiment | Assigned experiment, approved tools, workspace links, test plan, integration guidance | Approval powers, unrelated organisation records |
| Institution administrator | Manage its organisation's participation | Its applicants, participants, experiments, team membership and reports | Other institutions' records unless explicitly delegated |
| Reviewer / risk officer | Assess risk and evidence | Assigned cases, risk controls, evidence, questions, decision history | Ability to alter participant-submitted evidence |
| Oversight decision-maker | Make a formally authorised decision | Decision pack, recommendations, conditions, conflicts, complete audit trail | Platform operations or credentials |
| Platform operator | Keep the service safe and available | Provisioning, fleet health, policies, resource usage, operational audit | Participant content beyond operational need |
| Support agent | Resolve an access or workflow issue | Minimal support context, event references and permitted diagnostics | Unnecessary sensitive payloads or decision authority |

Roles are not assumed to be mutually exclusive. A person may have more than one capability, possibly in different organisations. The UI must derive available navigation and actions from the effective permissions returned by the backend.

### 1.2 Context model

Every authenticated request and screen must be clear about these scopes:

- **Person:** authenticated identity.
- **Organisation / institution:** the organisation currently selected and authorised.
- **Programme:** the programme or cohort under which activity is conducted.
- **Experiment:** the specific approved or proposed activity.
- **Workspace:** a technical environment attached to an experiment.
- **Test run:** one execution of a defined scenario.
- **Evidence item:** an artefact or record linked to an experiment, milestone, control or test run.

Do not infer scope from a client-supplied `org_id`. The backend resolves the actor's memberships and allowed resource scope. Client route IDs are selectors, not proof of authority.

### 1.3 Distinct state machines

The frontend must not collapse the following into one generic `status` field.

**Application lifecycle (proposed canonical presentation):**

`draft → submitted → screening → assessment → decision_pending → approved | approved_with_conditions | rejected | withdrawn`

The real backend enum remains authoritative. If the API uses different states, create one explicit adapter map; do not silently rename backend states in mutation payloads.

**Experiment lifecycle (proposed presentation):**

`setup → active → monitoring → completed`

Additional exception states may include `suspended`, `terminated`, `withdrawn` or `closed`, as defined by the backend governance model.

**Workspace lifecycle:**

The UI must map the Coder/provider states separately: `queued`, `provisioning`, `starting`, `running`, `stopping`, `stopped`, `failed`, `unhealthy`, `deleting`, `deleted`. Provider-native values must be preserved in diagnostics. Coder's documented lifecycle distinguishes Running, Stopped, Deleted, Failed and Unhealthy; the frontend can add intermediate presentation states only when it receives evidence for them.

**Test-run lifecycle:**

`queued → running → succeeded | failed | cancelled`

**Review lifecycle:**

`unassigned → assigned → in_review → information_requested | recommendation_ready → decided`

These are conceptual UI states until reconciled with the current API contract.

---

## 2. Information architecture and navigation

### 2.1 Public website

Top-level navigation should be short:

- Overview
- How it works
- Programmes
- Sectors
- Learning centre
- Sign in
- **Apply** (primary call to action)

Suggested public routes:

```text
/
/how-it-works
/programmes
/programmes/:programmeSlug
/sectors
/sectors/:sectorSlug
/learning
/learning/:articleSlug
/eligibility
/apply
/apply/:applicationId
/sign-in
/privacy
/terms
/accessibility
```

The public website must explain the programme, application requirements, what a controlled sandbox is, what participation does and does not mean, and which environments or services are actually available. Do not imply regulatory approval, authorisation, certification or a live deployment where that status has not been granted.

### 2.2 Participant workbench navigation

Keep the global participant navigation to four main destinations:

1. **Home** — next steps, deadlines, alerts and recent activity.
2. **Experiments** — drafts, active, suspended and completed experiments.
3. **Applications** — applications, questions and decisions.
4. **Learning & resources** — programme guide, sector guides, API documentation, onboarding material and support.

Profile, notifications, help and sign-out sit in the shell header/footer rather than becoming more top-level navigation entries.

Proposed routes:

```text
/app
/app/experiments
/app/experiments/new
/app/experiments/:experimentId
/app/experiments/:experimentId/build
/app/experiments/:experimentId/test-plan
/app/experiments/:experimentId/evidence
/app/experiments/:experimentId/controls
/app/experiments/:experimentId/activity
/app/applications
/app/applications/new
/app/applications/:applicationId
/app/resources
/app/resources/:resourceSlug
/app/notifications
/app/settings/profile
/app/settings/organisation
```

Inside an experiment, use a contextual secondary navigation with five primary sections:

- Overview
- Build
- Test plan
- Evidence
- Controls

Activity appears as a timeline on Overview and as a full page only when the audit/activity record needs deeper inspection. Team, experiment settings, export and closure are contextual actions, not permanent navigation items.

### 2.3 Institution and oversight console

Use the same design system but a different navigation registry and access boundary.

```text
/oversight
/oversight/applications
/oversight/applications/:applicationId
/oversight/experiments
/oversight/experiments/:experimentId
/oversight/reviews
/oversight/reviews/:reviewId
/oversight/reports
/oversight/audit
/oversight/administration
```

Main navigation:

- Overview
- Applications
- Experiments
- Reviews
- Reports
- Administration (only for users with relevant capabilities)

A reviewer must see only assigned/reviewable work. A decision-maker sees the decision queue only when granted the corresponding authority. A recommendation is not an approval. Any dual-control or separation-of-duties requirement must be enforced by the backend and represented clearly in the UI.

Institution administrators should be scoped to their own institution. Cross-institution portfolio visibility belongs only to appropriately authorised oversight users.

### 2.4 Platform operations console

This is a distinct operational surface and should not appear in participant navigation.

```text
/ops
/ops/fleet
/ops/workspaces
/ops/workspaces/:workspaceId
/ops/runtimes
/ops/network
/ops/quotas
/ops/services
/ops/audit
```

Only build controls for infrastructure that is actually deployed and has an authenticated backend operation. In the current target architecture the Kubernetes/Kata/CNI deployment is not yet live; therefore infrastructure screens must present a truthful “Not connected / Not provisioned” state rather than fabricated green health indicators.

### 2.5 Navigation behaviour

- Use a persistent left sidebar on desktop, approximately the supplied `15rem` width.
- Collapse to an icon rail only when the user chooses to, and keep labels available on hover/focus.
- At mobile widths, use a labelled drawer; do not compress the full navigation into tiny icon-only buttons.
- Use breadcrumbs for deep records, not for every page.
- Show the current organisation/programme context in the sidebar header or topbar.
- Keep the active item visually obvious using the supplied soft blue surface and blue text, not a heavy saturated block.
- Keep one global search/command affordance only if it has meaningful supported destinations; do not add an ornamental command palette.
- No more than two visible navigation levels in the standard sidebar.

---

## 3. Core user journeys and flows

### 3.1 Public discovery → application

**Goal:** A prospective participant understands the opportunity and can submit an application without needing assistance for ordinary steps.

1. Visitor lands on Overview.
2. Visitor reads How it works and eligibility.
3. Visitor selects a programme and sees the current programme's actual dates, sectors, rules and application requirements.
4. Visitor starts Apply.
5. Sign-in or account creation happens before a draft is created; preserve the intended destination after authentication.
6. Application wizard opens with a visible stepper and save state.
7. User completes each section, saves a draft and can return later.
8. Review screen shows all sections, missing items, attachments, consent and declaration wording.
9. User explicitly submits.
10. UI displays a dated receipt/reference and next expected stage. It does not imply acceptance.

**Application wizard sections:**

1. Applicant and organisation.
2. Innovation and problem statement.
3. Product/service and proposed use case.
4. Sector and affected users.
5. Data, integrations and third parties.
6. Risk, safeguards and consumer/user impact.
7. Testing objectives, scope, success measures and duration.
8. Team, supporting documents and declarations.
9. Review and submit.

Implementation requirements:

- Use section-level routes or a persistent wizard with deep-linkable steps; pick one pattern and stay consistent.
- Autosave only after the backend confirms persistence. Distinguish `Saving`, `Saved at 10:42`, and `Save failed`.
- Preserve server validation errors and map them to exact fields.
- Do not place every question on one long page.
- Explain sensitive or technical questions inline with short “Why we ask” content.
- File upload must show file type/size restrictions, upload progress, retry and removal before submission.
- Submission is an explicit, confirmed action. Disable duplicate submits while pending and use an idempotency key where supported.
- The final receipt must use the backend's application reference and server timestamp.

### 3.2 Application assessment → decision

**Goal:** Reviewer understands the case, records a defensible assessment and routes it to the correct authority.

1. Reviewer opens the review queue.
2. Queue provides saved filters: unassigned, assigned to me, awaiting applicant, ready for recommendation, overdue.
3. Reviewer opens an application with a consistent decision pack layout.
4. Header shows application reference, applicant, programme, current status, assigned reviewers and last update.
5. Left/content column contains submitted sections and attachments.
6. Right/context column contains checklist, risk categories, conflicts/declarations, comments and review history.
7. Reviewer records questions or requests additional information.
8. Applicant receives a notification and a specific response task.
9. Reviewer updates recommendation with rationale and linked evidence.
10. Authorised decision-maker records decision and conditions.
11. Every mutation creates an auditable event with actor, timestamp and target record.

Do not use a generic “Approve” button for all reviewer roles. Use separate actions such as `Request information`, `Save assessment`, `Submit recommendation`, and `Record decision`, exposed only when the corresponding server capability exists.

### 3.3 Approved experiment → onboarding

**Goal:** Turn an approval and its conditions into a practical, trackable setup process.

1. Participant sees the decision and any conditions in plain language.
2. Participant acknowledges applicable terms/declarations where required.
3. Participant assigns experiment owner and invites team members.
4. Participant completes a structured setup checklist: scope, permitted data, approved integrations, test objectives, contacts and reporting dates.
5. Institution/reviewer verifies required onboarding items if a gate is required.
6. User requests a workspace profile.
7. Backend validates entitlement, quotas, experiment status, approved profile and policy.
8. Provisioning begins asynchronously.
9. UI presents progress and lets the user leave the page; notifications communicate ready/failed state.
10. Workspace action appears only after readiness is confirmed by the provider/agent health signal.

### 3.4 Workspace provisioning → launch

The participant selects a **purpose**, not an infrastructure configuration.

Workspace creation screen asks for:

- Workspace purpose: IDE / notebook.
- Approved profile: for example, CPU development or approved notebook profile.
- Optional display name.
- Repository or project source only when that integration is approved.
- Dataset or input selection only from the authorised experiment catalogue.
- A short explanation for any partner-test host access request.

Do not show raw Kubernetes resources, node labels, RuntimeClass, pod YAML, service account names or arbitrary container images to participants.

**Provisioning UI states:**

`Preparing request → Validating access → Queued → Provisioning → Starting → Ready`

Failure branches:

- `Needs attention` — user action required, with a human-readable reason.
- `Could not start` — transient or provider error, with safe retry guidance and a support reference.
- `Stopped` — workspace can be restarted if policy permits.
- `Unavailable` — environment is not currently provisioned or enabled.

The backend must expose a stable workspace resource ID, canonical provider state, user-facing status, timestamps, allowed actions, launch URL and safe diagnostics. Do not guess status based on a long-running request or a successful create response alone.

### 3.5 Test execution and evidence

**Goal:** A test run is reproducible and its outputs can be attached to the right experiment and milestone.

1. Participant opens Test plan.
2. Participant selects an approved scenario and confirms inputs/parameters.
3. UI presents the expected impact, data scope, environment and any required approval.
4. Participant runs the test.
5. UI shows queued/running/completed state, start time, elapsed time and logs/output permitted for the user.
6. Test output becomes a versioned evidence item or can be selected into an evidence submission.
7. Participant adds a concise interpretation and links the output to a milestone/control.
8. Participant submits the evidence package.
9. Reviewer sees the exact submitted version and can request clarification without silently overwriting it.

Do not stream sensitive logs into general application telemetry. Redact credentials, tokens, personal information and confidential partner data according to the server's classification and policy.

### 3.6 Evidence review → closure

An evidence record should communicate:

- Evidence title and type.
- Origin: upload, test run, API/system event or reviewer record.
- Linked experiment, milestone, control and test scenario.
- Submitter and submitted timestamp.
- Version and integrity metadata if provided by backend.
- Review status and comments.
- Access classification and retention/deletion policy where applicable.

Submitted evidence is immutable from the participant's perspective. Corrections create a new version or replacement submission with history; do not overwrite an already reviewed record without traceability.

### 3.7 Suspend, terminate and close

Suspension and closure are consequential actions. Use a dedicated confirmation view showing:

- Why the action is being taken.
- Who has authority to take it.
- What happens to active workspaces and running jobs.
- What happens to data, evidence and access.
- Required notifications and outstanding submissions.
- Whether reactivation is possible.

The UI must wait for the backend result and display the authoritative outcome. Never report a workspace stopped or an experiment closed because a button was clicked.

---

## 4. Page layouts and wireframe direction

### 4.1 Global workbench shell

Desktop composition:

```text
┌───────────────────┬─────────────────────────────────────────────────────────────┐
│ BUFFR / SANDBOX   │ Breadcrumb / page title                  Search  Help  User │
│ Organisation      ├─────────────────────────────────────────────────────────────┤
│                   │                                                             │
│ WORKSPACE         │  Page title                          Primary action          │
│  Home             │  One sentence of context                                      │
│  Experiments      │                                                             │
│  Applications     │  Main content (max-width ~75rem)                              │
│  Learning         │                                                             │
│                   │  Primary column (8/12)             Context (4/12)             │
│                   │                                                             │
│                   │                                                             │
│ Help              │                                                             │
│ Profile           │                                                             │
└───────────────────┴─────────────────────────────────────────────────────────────┘
```

Recommended starting geometry (adapt to actual app and viewport):

- Sidebar: `15rem` from supplied token; collapsible on desktop.
- Topbar: 3.5–4rem.
- Content max width: supplied `75rem`.
- Reading width: supplied `46rem` for forms, help and long-form guidance.
- Main page gutter: supplied `--buffr-page-gutter` or the equivalent workbench spacing.
- Main content top spacing: around `1.5rem` on standard pages, more on marketing pages.
- Use a 12-column grid only where it makes hierarchy clearer; do not force every page into cards.

### 4.2 Participant home

Home is a task dashboard, not a KPI wall.

Recommended order:

1. Greeting plus current organisation/programme context.
2. One primary “Continue your experiment” or “Complete your application” action, based on real state.
3. **Next steps** list (maximum three prominently visible, with a link to all tasks).
4. **Your experiments** compact list with status, milestone and last activity.
5. **Recent activity** timeline.
6. One relevant learning/resource suggestion, contextual to the user's current stage.

Do not show generic counters like “Total users”, “Total services”, “Pod CPU” or decorative charts on this screen.

### 4.3 Experiment overview

Header:

- Breadcrumb: Experiments / experiment name.
- Experiment name and concise purpose.
- Status badge.
- Primary action: determined by next permitted task (e.g. Open workspace, Continue setup, Submit evidence).
- Overflow: team/settings/export/closure if authorised.

Body:

- Main column: purpose, approved scope, milestones and progress, next action, recent activity.
- Context column: programme, owner, dates, conditions needing attention, key contacts.
- Avoid displaying all metadata at once. Put full record details in a collapsible details region.

### 4.4 Experiments list

Use one readable table/list with:

- Experiment name.
- Programme.
- Status.
- Current milestone / next task.
- Owner.
- Last activity.
- Row action.

Controls: search, status filter, programme filter and sort. Default view should be “Needs attention” or “All active”, not an empty filter-heavy toolbar. Store filters in URL search parameters so a view can be shared/bookmarked where policy permits.

### 4.5 Application wizard

Use one question group per page/step. Each page has:

- Step name and short explanation.
- A clear progress indicator (e.g. Step 3 of 9, not a misleading percentage if sections have different weights).
- Labelled controls and short helper text.
- Inline `Why we ask` disclosure for unfamiliar concepts.
- Back and Continue actions.
- Persistent save state.
- Validation summary at the top when submission fails, with links to affected fields.

### 4.6 Reviewer decision pack

Use a high-readability split layout:

- Header and status.
- Main content: application/experiment record, evidence and documents.
- Side panel: assigned reviewer, checklist, risk/condition summary and action panel.
- Activity/audit history below or in a dedicated tab.

Do not put decision actions in an unlabeled icon row. Consequential actions must have explicit text, confirmation and resulting receipt/event.

### 4.7 Workspace launch page

Keep this page intentionally small:

- “Your development environments” heading.
- One or two eligible environment choices.
- Plain-language descriptions and approved resource profile.
- Workspace status and last-used time.
- One primary launch/resume action.
- Secondary stop action where authorised.
- Link to workspace usage rules and support.

After launch, open the isolated code-server/Jupyter application in its intended surface (prefer a controlled same-site route or signed provider link; follow the actual SSO/security design). Do not put browser-visible platform secrets in the launch URL.

### 4.8 Learning centre

Organise resources by the user's task, not by internal department:

- Understand the sandbox.
- Prepare an application.
- Data and privacy basics.
- Risk and safeguards.
- Build and integration guides.
- Testing and evidence.
- Reporting and closure.

Add short contextual learning links beside unfamiliar fields and steps. Do not interrupt workflows with mandatory video modals. Clearly distinguish authoritative programme guidance from general educational material.

### 4.9 Responsive behaviour

- At tablet widths, sidebar collapses to a drawer and 2-column pages become one column.
- At mobile widths, all key actions remain available without horizontal scrolling.
- Tables become cards or a focused horizontal table with an accessible label and clear scroll affordance; do not hide key columns silently.
- Split reviewer packs stack content and decision panel in a deliberate order.
- Dialogs become full-screen sheets on narrow screens where appropriate.
- Respect WCAG 2.2 AA reflow expectations at narrow viewports; complex data tables may be an exception only where two-dimensional layout is essential.

---

## 5. Design system rules — use the supplied tokens

### 5.1 Brand decisions to preserve

Keep the supplied tokens as the single visual authority:

- Headings: Outfit variable font.
- Body/UI: Inter variable font.
- Data, IDs, timestamps, code and technical metadata: JetBrains Mono.
- Brand navy: `#171D35`.
- Primary blue: `#0029D6`.
- Warm page surface: `#F7F6F2`.
- Elevated surface: `#FFFFFF`.
- Hairline border: `#E5E7EB`.
- Control boundary: `#656B7E`.
- Muted text: `#5A6178`.
- Dark code/workspace palette: existing `--workspace-*` tokens.
- Radius: `0.5rem` controls, `0.75rem` panels, pill only for chips/badges where suitable.

Do not introduce a second primary blue, gradients on every card, glassmorphism, neon glows or a permanent dark mode for the ordinary workbench.

### 5.2 Semantic token usage

Continue using the supplied CSS custom properties. Add semantic aliases for component/layout intent rather than adding unrelated raw hex values in feature CSS.

Suggested additive tokens (not replacements):

```css
:root {
  --buffr-shell-sidebar-width: var(--buffr-sidebar-width);
  --buffr-shell-header-height: 3.75rem;
  --buffr-content-max: var(--buffr-content-width);
  --buffr-reading-max: var(--buffr-reading-width);
  --buffr-control-height: 2.75rem;
  --buffr-table-row-min-height: 3.25rem;
  --buffr-divider: var(--buffr-border);
  --buffr-panel-radius: var(--buffr-radius-panel);
  --buffr-control-radius: var(--buffr-radius-control);
}
```

The supplied `--buffr-space-*` aliases intentionally do not form a perfectly linear numeric scale (`space-7` and `space-8` both resolve to 3rem). Do not assume the number is a mathematical step. Use semantic aliases or the existing values as documented.

### 5.3 Typography scale

- Page title: Outfit, 28–32px desktop; 24–28px mobile.
- Section title: Outfit, 20–24px.
- Card/region title: Inter 15–17px semibold or Outfit where it is truly a heading.
- Body: Inter 14–16px; avoid dense 12px body text.
- Supporting metadata: Inter 12–13px, with sufficient contrast.
- IDs, reference numbers, timestamps and code: JetBrains Mono 12–13px.

Don't use uppercase labels for whole paragraphs. Small uppercase labels are for short section eyebrow text only.

### 5.4 Status colour and wording

Use colour as a secondary cue and always include text/icon/accessible label.

| Meaning | Token | Example wording |
|---|---|---|
| Normal / draft / neutral | Navy/muted/neutral border | Draft, Not started, Stopped |
| Information / in progress | Blue/info | In review, Provisioning, Awaiting response |
| Success / complete | Green | Approved, Ready, Completed |
| Attention / due | Amber | Action required, Due soon, Condition outstanding |
| Failure / blocked | Red | Failed, Rejected, Suspended (only if that is the actual state) |

Do not style “Approved with conditions” as unconditional success. Show the conditions clearly. “Suspended” is not synonymous with failure; its styling and wording should reflect its governance meaning.

### 5.5 Identity card specimen styles

The supplied `.idcard-*` specimen classes are a specialised preview component, not the ordinary application shell. Keep them isolated in `IdentityCardPreview` styles/module. Any specimen data must be synthetic and permanently watermarked as a specimen; never use real identity-card data in sample screenshots, seeded fixtures or public demos.

### 5.6 Font pipeline

Keep `brand/fonts` as the only source of truth. The existing `scripts/sync-brand-fonts.mjs` should run before each app's dev/build process, and CI should assert that all three variable font files exist in the served app output. Do not load Google Fonts or another external font source as a fallback in production.

---

## 6. Component architecture and inventory

Build components in three layers. Do not create a bespoke component for every individual page if a governed shared pattern exists.

### 6.1 Foundation / primitives

- `Button` — primary, secondary, outline, ghost, destructive; loading and disabled states.
- `IconButton` — icon-only, mandatory accessible label/tooltip.
- `TextField`, `Textarea`, `Select`, `Combobox`, `Checkbox`, `RadioGroup`, `Switch`, `DatePicker`.
- `Field` — label, required state, help text, validation message and description.
- `Badge` / `StatusBadge` — text-first semantic state.
- `Alert`, `InlineNotice`, `Toast` — distinguish persistent warning from transient confirmation.
- `Dialog`, `Sheet`, `Popover`, `DropdownMenu`, `Tooltip`.
- `Tabs`, `Breadcrumb`, `Pagination`, `Separator`, `Accordion`.
- `Skeleton`, `EmptyState`, `ErrorState`, `PermissionState`.
- `DataTable`, `FilterBar`, `SearchInput`, `SortButton`.
- `Avatar`, `AvatarGroup`, `UserMenu`.
- `FileUpload`, `FileItem`, `AttachmentList`.

Use accessible primitives (e.g. Radix-backed shadcn components) as the basis. All interactive controls must support keyboard operation, visible focus and meaningful labels.

### 6.2 Layout components

- `PublicSiteHeader` and `PublicSiteFooter`.
- `AppShell` — authenticated workbench structure.
- `AppSidebar` — capability-filtered navigation.
- `AppTopbar` — breadcrumbs, title context, notifications and user menu.
- `OrganisationSwitcher` — only when the user is authorised for more than one organisation.
- `ProgrammeContext` — shows selected programme/cohort.
- `PageHeader` — title, description, breadcrumb and one primary action.
- `PageContainer` — content width and gutter rules.
- `SplitLayout` — main content + context panel.
- `ExperimentShell` — experiment heading and contextual tabs.
- `DecisionPackLayout` — reviewer-specific content/action split.
- `WorkspaceLaunchLayout` — clean workspace entry page.
- `OpsShell` — separate platform operations navigation and visual affordances.

### 6.3 Domain components

| Component | Responsibility |
|---|---|
| `ApplicationStatusBadge` | Maps authoritative application state to plain-language state and colour |
| `ExperimentStatusBadge` | Separate experiment state presentation |
| `WorkspaceStatusBadge` | Provider lifecycle presentation and safe diagnostics |
| `LifecycleStepper` | Shows business process stages without pretending infrastructure is a stage |
| `NextActionPanel` | One actionable next step, owner, due date and destination |
| `MilestoneList` | Experiment milestones, state, deadline and evidence links |
| `ConditionList` | Conditions, owners, due dates, evidence and resolution status |
| `RiskControlCard` | Risk statement, mitigation, owner, control status and evidence |
| `EvidenceItem` | Version, origin, submitter, date, access level and review state |
| `EvidenceChecklist` | Evidence requirements mapped to a milestone/control |
| `ReviewDecisionPanel` | Role-authorised review actions with confirmation and rationale |
| `ActivityTimeline` | Chronological, actor-attributed events |
| `WorkspaceProfileCard` | Participant-safe profile choice; never exposes raw node/pod config |
| `WorkspaceProvisioningProgress` | Backend-confirmed provisioning progress and retry actions |
| `WorkspaceLaunchCard` | Open/resume/stop actions based on actual status/capability |
| `TestRunCard` | Scenario, inputs summary, status, timings and output reference |
| `IntegrationRequestCard` | Partner/endpoint access request, purpose, approval state and expiry |
| `AuditEventDetails` | Full permitted audit metadata and correlation reference |

### 6.4 Component rules

- Components receive typed data and callbacks; do not let leaf components call arbitrary endpoints.
- Domain components must not duplicate status mapping logic. Use shared state adapters.
- No hidden side effects inside render functions.
- Confirm destructive/irreversible operations with a dialog that explains consequences.
- Use toasts for “saved” or “copied”, not for errors that require user action.
- A dialog is for a focused decision, not a multi-step workflow that deserves a page.
- Tables need loading, empty, error, selection and mobile behaviours, not only the happy path.
- Every component must have a story/example state for default, pending, error, disabled and empty where relevant.

---

## 7. Frontend technical architecture

### 7.1 First inspect the existing repository

Before installing or migrating anything, inspect:

- `package.json` and lockfile.
- Existing app/router and route tree.
- Existing state/query libraries.
- Existing component library and CSS pipeline.
- Existing auth/session model.
- Existing generated API clients/OpenAPI documents.
- The shared brand token location and font sync script.
- Current lint, typecheck, unit, visual and E2E test scripts.

Do not introduce a second router, UI kit, form library, animation library or server-state cache if an equivalent is already soundly implemented. Preserve the existing application framework and build conventions unless a documented blocker justifies a migration.

### 7.2 Recommended baseline where the repository has no established choice

| Concern | Recommended baseline | Rule |
|---|---|---|
| Language | TypeScript strict mode | No `any` in domain/API boundaries without a documented reason |
| UI | React | Follow existing repo if not React |
| Routing | React Router data router or existing router | Pick one; never add a second competing router |
| Server state | TanStack Query | Cache API data; invalidate related queries after successful mutations |
| Forms | React Hook Form + Zod | Schema validation, accessible field errors, server errors mapped back to fields |
| Primitives | shadcn/ui with Radix primitives | Own source in repo; theme using Buffr tokens |
| Icons | Lucide | One icon family; consistent stroke/size |
| Charts | Apache ECharts | Use only where comparison/trend/distribution changes a decision |
| Tables | Existing table system or TanStack Table | Server-side pagination/filter/sort for large datasets |
| Animation | CSS first; Motion for React when needed | Respect reduced-motion; avoid multiple animation systems in app chrome |
| Testing | Vitest/Testing Library + Playwright | Test user journeys and API state transitions |

For routes and query data, choose one ownership model. If React Router is already in use, let it own navigation and route boundaries; use TanStack Query as the shared server-state cache. Route loaders may prefetch through the query client, but do not create separate conflicting copies of the same server data in local component state.

### 7.3 Suggested frontend folder structure

Adapt to the existing monorepo rather than moving files wholesale. A target shape could be:

```text
apps/
  sandbox-web/
    src/
      app/
        providers/
        router/
        auth/
        access/
      routes/
        public/
        participant/
        oversight/
        operations/
      features/
        applications/
        experiments/
        workspaces/
        test-runs/
        evidence/
        reviews/
        learning/
        notifications/
      components/
        ui/
        layout/
        domain/
      lib/
        api/
        query/
        schemas/
        formatting/
        telemetry/
      styles/
        tokens.css
        globals.css
      test/
        fixtures/
        contracts/
        e2e/
brand/
  fonts/
scripts/
  sync-brand-fonts.mjs
```

`components/ui` contains low-level shared primitives. `features/*` owns business workflows and queries/mutations. `routes/*` composes pages. API transport and contracts remain in `lib/api`; no direct `fetch()` scattered through UI components.

### 7.4 API integration boundary

The existing backend has 53 NestJS services. The frontend must not invent service endpoints or make direct calls to internal microservices. First reconcile the route/operation catalogue against `docs/API.md` and the actual OpenAPI/DTO definitions.

Create a typed frontend API adapter for business capabilities, for example:

```ts
export interface SandboxApi {
  applications: {
    list(input: ApplicationListInput): Promise<Page<ApplicationSummary>>;
    get(id: string): Promise<ApplicationDetail>;
    saveDraft(id: string, input: ApplicationDraftInput): Promise<ApplicationDetail>;
    submit(id: string, input: SubmitApplicationInput): Promise<SubmissionReceipt>;
  };
  experiments: {
    list(input: ExperimentListInput): Promise<Page<ExperimentSummary>>;
    get(id: string): Promise<ExperimentDetail>;
    getOverview(id: string): Promise<ExperimentOverview>;
  };
  workspaces: {
    list(experimentId: string): Promise<WorkspaceSummary[]>;
    request(experimentId: string, input: WorkspaceRequestInput): Promise<WorkspaceRequestReceipt>;
    get(workspaceId: string): Promise<WorkspaceDetail>;
    performAction(workspaceId: string, action: WorkspaceAction): Promise<WorkspaceDetail>;
  };
  evidence: {
    list(experimentId: string): Promise<Page<EvidenceSummary>>;
    submit(experimentId: string, input: EvidenceSubmissionInput): Promise<EvidenceDetail>;
  };
}
```

These are frontend capability interfaces, not claims that matching endpoints already exist. Each method must be implemented against an existing backend operation or recorded as a backend contract gap. Do not stub success responses in production.

API transport requirements:

- Use the existing authentication/session mechanism.
- Prefer secure, HttpOnly, SameSite cookies where the architecture supports a same-site session/BFF.
- Never store platform/service credentials in `localStorage`, `sessionStorage`, URL query strings or browser-readable config.
- Include a request/correlation ID and structured error handling.
- Use `AbortSignal` for route changes and cancelled searches.
- Distinguish 401 (authentication), 403 (authorisation), 404 (not found or intentionally concealed), 409 (state conflict), 422 (validation), 429 (rate limit) and 5xx (service issue).
- Render server error messages only after safe sanitisation; do not expose stack traces or internal hostnames.
- Enforce tenant and resource authorization on every backend operation. A hidden menu item or route guard is not security.

### 7.5 Data loading and mutation rules

- Server state belongs in the query cache, not duplicated with `useState`.
- Local state is for UI-only concerns: open tab, temporary draft input, popover, layout preference.
- Query keys must include the resource scope that determines the data (e.g. experiment ID), but never act as the security boundary.
- Invalidate affected queries after successful mutations: for example, a workspace request invalidates the experiment workspace list and relevant experiment overview.
- Do not optimistically mark an application approved, workspace ready, evidence reviewed or experiment closed. These are authoritative backend transitions.
- Optimistic updates may be used only for reversible, low-risk preferences such as a display setting or an explicitly safe UI-only action.
- Long-running operations must return a request/resource ID and be polled or updated from server-sent events/WebSocket according to the backend contract. Use bounded exponential backoff and stop polling when the view unmounts or the resource reaches a terminal state.
- On reconnect, refresh authoritative state rather than assuming the last client event was delivered.

### 7.6 Example: typed API client

```ts
export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly requestId?: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const response = await fetch(path, {
    ...init,
    credentials: "same-origin",
    headers: {
      Accept: "application/json",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...init.headers,
    },
  });

  const requestId = response.headers.get("x-request-id") ?? undefined;
  const contentType = response.headers.get("content-type") ?? "";
  const payload = contentType.includes("application/json")
    ? await response.json().catch(() => undefined)
    : await response.text().catch(() => undefined);

  if (!response.ok) {
    const message =
      typeof payload === "object" && payload && "message" in payload
        ? String((payload as { message: unknown }).message)
        : `The request could not be completed (${response.status}).`;
    throw new ApiError(message, response.status, requestId, payload);
  }

  return payload as T;
}
```

Use the existing generated client if one exists. The example above assumes same-origin cookie authentication and must be adapted to the actual Buffr auth and API gateway. It is not an instruction to create an unprotected public API path.

### 7.7 Example: role/capability-filtered navigation

```ts
export type Capability =
  | "application.read"
  | "application.create"
  | "experiment.read"
  | "experiment.manage"
  | "workspace.request"
  | "evidence.submit"
  | "review.read"
  | "review.recommend"
  | "decision.record"
  | "platform.ops.read";

export interface NavigationItem {
  label: string;
  href: string;
  required?: Capability[];
}

export const participantNavigation: NavigationItem[] = [
  { label: "Home", href: "/app" },
  { label: "Experiments", href: "/app/experiments", required: ["experiment.read"] },
  { label: "Applications", href: "/app/applications", required: ["application.read"] },
  { label: "Learning & resources", href: "/app/resources" },
];

export function visibleNavigation(
  items: NavigationItem[],
  capabilities: ReadonlySet<Capability>,
) {
  return items.filter((item) =>
    (item.required ?? []).every((capability) => capabilities.has(capability)),
  );
}
```

The capability list shown to the browser is for presentation only. The server must enforce permissions independently for all loaders, actions, API endpoints and file operations. Do not accept a client-provided capability as authority.

### 7.8 Example: query/mutation wiring for a workspace request

```ts
import { useMutation, useQueryClient } from "@tanstack/react-query";

export function useRequestWorkspace(experimentId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: WorkspaceRequestInput) =>
      sandboxApi.workspaces.request(experimentId, input),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["experiments", experimentId, "workspaces"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["experiments", experimentId, "overview"],
        }),
      ]);
    },
  });
}
```

On success, show the request state returned by the backend. Do not set `status: "ready"` in the client. The creation receipt and subsequent workspace detail determine the actual state.

### 7.9 Example: form schema and accessible field errors

```ts
import { z } from "zod";

export const experimentProposalSchema = z.object({
  title: z.string().trim().min(5).max(120),
  problemStatement: z.string().trim().min(30).max(5000),
  sectorId: z.string().min(1),
  objective: z.string().trim().min(20).max(3000),
  requestedDurationWeeks: z.number().int().min(1).max(104),
});

export type ExperimentProposalValues = z.infer<typeof experimentProposalSchema>;
```

Use React Hook Form with `zodResolver`, server validation errors mapped by field path, and a summary that links to invalid controls. The frontend schema improves usability; the backend remains the authority for validation and approval rules.

### 7.10 Example: separate state mappings

```ts
export type WorkspaceProviderState =
  | "queued" | "provisioning" | "running" | "stopped"
  | "failed" | "unhealthy" | "deleted";

export const workspacePresentation = {
  queued: { label: "Queued", tone: "info" },
  provisioning: { label: "Preparing environment", tone: "info" },
  running: { label: "Ready", tone: "success" },
  stopped: { label: "Stopped", tone: "neutral" },
  failed: { label: "Could not start", tone: "danger" },
  unhealthy: { label: "Needs attention", tone: "warning" },
  deleted: { label: "Removed", tone: "neutral" },
} as const;
```

This is a display adapter, not a provider state machine. Confirm the exact enum from the Coder integration/provider contract and preserve unknown future states with a safe fallback rather than crashing.

---

## 8. Visual and interaction guidance

### 8.1 Visual language

The default interface should feel:

- Institutional but not bureaucratic.
- Technical but not intimidating.
- Warm and readable rather than sterile.
- Structured rather than card-heavy.
- Confident without promotional gradients or oversized slogans inside the workbench.

Use white elevated panels on warm-white canvas selectively. Most pages should be built from headings, text, dividers, lists and tables. Cards are for grouped objects that have their own action or summary, not every paragraph.

### 8.2 Density budget

- One clear page title and one short description.
- One dominant action per screen/context.
- Two to four key content regions on a standard page.
- No more than four summary metrics unless the user's task is explicitly comparative.
- Filters should be collapsed or context-sensitive when there are few records.
- Use accordions for secondary technical detail, not to hide important requirements.
- Avoid multiple nested cards. A card inside a card is an exception, not a standard layout.

### 8.3 Motion

Default to CSS for hover, focus, open/close and short opacity transitions. Use Motion for React only where a coordinated transition materially improves orientation, and respect `prefers-reduced-motion`. Anime.js may be used for a discrete public-site brand interaction, but do not run Motion and Anime.js across the same UI layer. No looping animated backgrounds, parallax or animated charts in the workbench.

### 8.4 Tables and charts

Use tables for records and comparison. Use Apache ECharts for:

- Portfolio trends over time.
- Test-run comparisons.
- Experiment progress or outcome distributions.
- Risk/control summaries when a visual comparison reveals a meaningful pattern.

Do not chart a single number or turn every metric into a chart. Every chart needs a title, date range, units, accessible summary/table alternative and clear empty state. Do not use pie charts for high-cardinality categories. Charts in the reviewer/oversight area may be denser than participant home.

### 8.5 Empty, loading, error and permission states

Every route and major component must define:

- **Loading:** skeleton shaped like the content; keep navigation and page context stable.
- **Empty:** explain why it is empty and provide the next valid action.
- **Error:** plain-language issue, request/correlation reference where useful, retry if safe.
- **Forbidden:** explain that access is not available; do not leak whether a hidden record exists.
- **Not found:** clear recovery link.
- **Stale/offline:** show last successful refresh and a reconnect/retry action; do not imply actions succeeded offline.
- **Partial data:** identify what is unavailable rather than replacing the whole screen with a generic error.

### 8.6 Accessibility and input behaviour

Target WCAG 2.2 AA for the application. Minimum requirements:

- Semantic landmarks, headings, labels and buttons.
- Visible keyboard focus using Buffr focus tokens.
- Correct focus management for dialogs, menus and sheets.
- Keyboard-accessible tables and menus.
- Status communicated in text, not colour alone.
- Field errors announced and linked to their controls.
- `aria-live` for save state, upload/provision progress and important asynchronous updates.
- 44px touch targets where practical (the supplied `--buffr-touch` token).
- Reflow without loss of essential functionality at narrow widths.
- Reduced-motion support.
- Contrast tests for text, controls, boundaries and focus states.

---

## 9. Security, privacy and governance in the frontend

The frontend is a presentation and interaction layer, not the trust boundary.

### 9.1 Non-negotiable rules

- Never embed Kubernetes, Coder provisioner, cloud, database, signing or partner credentials in frontend bundles.
- Never place workspace agent tokens or temporary credentials in URLs, analytics events or error reports.
- Do not trust `org_id`, `user_id`, role or permission values submitted by the browser.
- Do not let participants select arbitrary container images, Kubernetes resources, network destinations or privileged runtime settings.
- Do not render arbitrary uploaded HTML or execute participant-provided scripts in the workbench origin.
- Serve notebook/IDE environments under an isolated origin or security boundary as established by the deployment design; do not assume an iframe alone isolates them.
- Use short-lived, audience-bound workspace launch credentials managed server-side.
- Apply CSP and security headers based on the actual app/IDE origins and integrations.
- Redact secrets and personal data from frontend logs, error reporting, query caches and browser diagnostics.
- Provide explicit confirmation before irreversible actions and preserve the server-side audit event.

### 9.2 Privacy-by-design UI

- Explain the purpose of each material data collection point.
- Request only fields necessary for the application or experiment stage.
- Display access scope and data classification on evidence/data resources where the backend provides it.
- Avoid displaying full sensitive data in tables; prefer masked identifiers and click-through authorised detail.
- Do not copy sensitive data into notifications, page titles, URLs or analytics.
- Present consent/authorisation status as a source-backed record, including who granted it, what scope it covers, when it expires/revokes and the source of truth where applicable.
- Make export/download permissions explicit and audit relevant downloads.
- Respect retention and deletion policy enforced by backend; frontend deletion controls must not promise deletion where legal/audit retention applies.

### 9.3 Review and evidence integrity

- Preserve submitter, version, timestamps, linked milestone/control and review result.
- Distinguish participant notes from reviewer comments and formal decisions.
- Never silently edit submitted evidence on behalf of a reviewer.
- Show when data was last updated and whether the content is current, superseded or withdrawn.
- The UI must not calculate a formal risk score or approval outcome unless the backend contract explicitly returns that result and its interpretation is approved.

---

## 10. Test strategy and acceptance criteria

### 10.1 Automated test layers

1. **Typecheck/lint:** strict TypeScript, import boundaries, no unused/dead UI code.
2. **Unit tests:** state adapters, date/number formatting, validators, permission-to-navigation presentation, reducers.
3. **Component tests:** fields, dialogs, status badges, tables, empty/loading/error states and keyboard interaction.
4. **Contract tests:** frontend API adapters against generated OpenAPI/types or agreed API fixtures; reject accidental endpoint/DTO drift.
5. **E2E tests:** full user journeys from application through experiment evidence and reviewer decision.
6. **Visual regression:** key screen widths and component states; update snapshots only after review.
7. **Accessibility checks:** automated axe scans plus manual keyboard/screen reader testing.
8. **Security checks:** route authorization bypass attempts, tenant ID substitution, hidden resource IDs, XSS/file preview, token leakage and CSP.

### 10.2 Required end-to-end scenarios

- Applicant can create, save, resume and submit an application.
- Duplicate submit does not create duplicate applications.
- Applicant cannot see another organisation's application by changing a URL ID.
- Reviewer can request information and applicant sees the exact outstanding request.
- Reviewer without decision authority cannot record the final decision, even by calling the API directly.
- Decision-maker sees the decision pack and records a decision with required rationale/conditions.
- Approved participant can request only an allowed workspace profile.
- Workspace progress reflects provider state and never claims readiness early.
- User can reopen a stopped workspace only if permitted.
- Failed/unhealthy workspace displays a safe recovery path.
- Participant can run an allowed test and attach the correct output as evidence.
- Submitted evidence remains versioned and attributable.
- A reviewer can comment/request clarification without mutating submitted evidence.
- Experiment suspension/closure explains and records consequences.
- Platform operations pages are inaccessible to participant-only accounts.
- All principal flows work with keyboard and at mobile widths.

### 10.3 Screen acceptance checks

For every route, QA must verify:

- Correct page title, breadcrumb and navigation selection.
- Correct organisation/programme/experiment context.
- Data is from the API, not hardcoded fixtures in production.
- Loading, empty, error, forbidden and not-found cases exist.
- Primary and secondary actions are capability-gated in the UI and authorised by the API.
- Mutations reflect server-confirmed outcomes.
- Form validation, save feedback and retry work.
- No sensitive value appears in URL, browser storage, frontend logs or analytics.
- Responsive layout and accessible focus/labels work.

### 10.4 Definition of Done for a page

A page is not complete when it merely looks correct. It is complete when:

1. Route exists and is linked from the correct navigation.
2. API query and mutation are mapped to a real backend contract.
3. Loading/empty/error/permission states are implemented.
4. Inputs are validated both client-side and server-side.
5. Actions have correct capability and server-authorisation enforcement.
6. Events are auditable where the operation is governed.
7. Keyboard, mobile and accessibility checks pass.
8. Unit/component/E2E coverage exists for the critical behaviour.
9. No placeholder controls, dead links or fake metrics remain.
10. Product owner accepts the screen's wording and next-step logic.

---

## 11. Delivery plan — frontend gates

Do not build every screen simultaneously. Deliver vertical slices that connect a real user journey to the backend and, where relevant, to the compute plane.

### FE-0 — Repository and contract discovery

**Tasks**
- Inspect frontend apps, package manager, router, UI libraries, auth, API client, fonts, tests and CI.
- Read `docs/API.md`, existing DTO/OpenAPI contracts and the current implementation plan.
- Map each proposed screen and interaction to a real API operation.
- Produce a route-to-capability matrix and identify backend gaps.
- Confirm current product roles and permission source with the backend.

**Exit criteria**
- No framework migration proposed without a documented need.
- Every initial route has an owner and API contract or is explicitly labelled blocked.
- Navigation is driven from one typed registry.
- Canonical state mapping is documented per domain.

### FE-1 — Design system and authenticated shell

**Tasks**
- Sync self-hosted fonts in dev/build/CI.
- Implement Buffr tokens and semantic aliases.
- Build primitives, app shell, responsive sidebar, topbar, breadcrumbs, page header and status badges.
- Implement capability-filtered navigation as presentation only.
- Add loading/empty/error/forbidden states.

**Exit criteria**
- All shell routes work on desktop/tablet/mobile.
- No duplicate tokens or competing UI libraries.
- Keyboard and focus behaviour pass.

### FE-2 — Application vertical slice

**Tasks**
- Public programme and eligibility pages.
- Sign-in return path.
- Multi-step application wizard with save/resume.
- Supporting document upload.
- Review and submit receipt.
- Applicant application list/detail and status.

**Exit criteria**
- Create → draft save → resume → validation → submit journey passes E2E.
- Backend owns application state and tenant access.

### FE-3 — Participant experiment workbench

**Tasks**
- Home with next actions.
- Experiment list, detail and contextual navigation.
- Milestones, conditions and team summary.
- Learning/resource contextual links.

**Exit criteria**
- Every visible status/action is sourced from the backend.
- No KPI placeholders or empty decorative widgets.

### FE-4 — Workspace and development tools

**Tasks**
- Workspace profile selection backed by approved profiles.
- Workspace request and asynchronous status view.
- Coder launch integration and stopped/failed/unhealthy states.
- Notebook launch integration only when gate 4 is cleared.
- Safe usage guidance, quotas and workspace lifecycle actions.

**Exit criteria**
- The UI never creates or claims a workspace without confirmed backend state.
- Only approved profile values can be requested.
- No secrets reach the browser.
- Gate-3 network enforcement remains a prerequisite for untrusted notebook execution.

### FE-5 — Tests, evidence and governance

**Tasks**
- Test plan and test-run history.
- Evidence upload/selection, versioning and linkage.
- Risk controls and conditions.
- Review comments and clarification workflow.

**Exit criteria**
- Evidence is attributable, versioned and scoped.
- Reviewer and participant views have the correct separation.

### FE-6 — Institution and oversight console

**Tasks**
- Application queues and case detail.
- Assignment, screening, assessment and information request.
- Recommendations and formal decisions with separation of duties.
- Experiment portfolio and reports.
- Oversight audit views.

**Exit criteria**
- Tenant boundaries and decision authority pass negative permission tests.
- No recommendation is represented as an approval.

### FE-7 — Platform operations frontend

**Tasks**
- Fleet, provisioning, runtimes, network policy, quotas and service observability views.
- Link operational objects to safe diagnostic details.
- Gate any mutating control behind dedicated operator capability and audit.

**Exit criteria**
- Only deployed infrastructure is represented as live.
- No operator action bypasses the platform control plane.

### FE-8 — Production hardening

**Tasks**
- Cross-browser/responsive tests.
- Accessibility review.
- Security/privacy review.
- Performance and bundle analysis.
- Visual regression review.
- Error/telemetry redaction verification.
- Content review and help/support paths.

**Exit criteria**
- Critical user journeys pass.
- No dead links, inert buttons, fake status, test-only fixtures or unowned routes remain.
- Release evidence and known limitations are recorded.

---

## 12. Out-of-scope and anti-patterns

Do not implement the following as part of the initial user workbench:

- A full cloud-provider console clone.
- A visual Kubernetes dashboard for participants.
- A general-purpose IDE built inside Buffr.
- A full Jupyter interface reimplementation.
- A workflow builder or node graph unless a real user task requires it.
- Social feeds, gamification, leaderboards or public participant rankings.
- Chat as the default interaction for every process.
- Multiple competing dashboards for the same user role.
- Arbitrary user-defined network access.
- Arbitrary container image selection.
- AI-generated approval decisions or unsupervised risk decisions.
- Fake chart data, testimonial placeholders, invented programme statistics or simulated “live” activity.

A future capability must have a user, a job, an authoritative data source, a permission model, an API contract, an owner and acceptance criteria before it enters navigation.

---

## 13. Upstream references and implementation examples

Use these references for specific implementation patterns. Pin dependencies to tested versions in the repository; upstream documentation may move over time.

### Core UI and navigation

- [shadcn/ui Sidebar](https://ui.shadcn.com/docs/components/radix/sidebar) — composable sidebar provider, sticky header/footer, grouped navigation and responsive behaviour.
- [shadcn/ui Dashboard Blocks](https://ui.shadcn.com/blocks/dashboard) — useful layout code examples; use as a structural reference, not as a reason to add more KPI cards.
- [Radix Dropdown Menu](https://www.radix-ui.com/primitives/docs/components/dropdown-menu) — keyboard navigation, focus management and menu behaviour.
- [Tailwind theme variables](https://tailwindcss.com/docs/theme) — using CSS variables as design tokens if Tailwind is already part of the stack.

### Forms and data

- [shadcn/ui React Hook Form guide](https://ui.shadcn.com/docs/forms/react-hook-form) — Zod, `zodResolver`, controlled fields and field-level errors.
- [TanStack Query queries](https://tanstack.com/query/latest/docs/framework/react/guides/queries) — typed server-state queries and cache keys.
- [TanStack Query invalidation](https://tanstack.com/query/latest/docs/framework/react/guides/query-invalidation) — refresh affected data after successful mutations.
- [React Router data loading](https://reactrouter.com/start/framework/data-loading) — route data and an important warning: protected route loaders/actions must authenticate and authorise independently or through server middleware.
- [Coder template parameters](https://coder.com/docs/admin/templates/extending-templates/parameters/) — make workspace selections declarative in the Coder template so the user-facing options match provisioned resources.
- [Coder workspace lifecycle](https://coder.com/docs/v2.40/workspaces/workspace-lifecycle) — distinguish running, stopped, deleted, failed and unhealthy states.
- [KubeSpawner profile options](https://jupyterhub-kubespawner.readthedocs.io/en/latest/spawner.html) — server-side validation of user-selected notebook profile options.

### Charts, animation and accessibility

- [Apache ECharts dataset handbook](https://echarts.apache.org/handbook/en/concepts/dataset/) — dataset-driven chart configuration.
- [Apache ECharts component/series cheat sheet](https://echarts.apache.org/en/cheat-sheet.html) — chart capabilities; use a small subset appropriate to the task.
- [Motion reduced-motion hook](https://motion.dev/docs/react-use-reduced-motion) — adapt or disable movement for users who prefer reduced motion.
- [Anime.js with React](https://animejs.com/documentation/getting-started/using-with-react) — scoped animation lifecycle if Anime.js is used for a discrete marketing interaction.
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/) — reflow and interaction/accessibility requirements.
- [Playwright locators](https://playwright.dev/docs/locators) — prefer user-facing roles, labels and text for resilient E2E tests.
- [OWASP Micro Frontend Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Micro_Frontend_Security_Cheat_Sheet.html) — client-side route/role checks are not authorisation; enforce permissions for every backend request.

### Reference component libraries

- [Kokonut UI](https://github.com/kokonut-labs/kokonutui) — source-owned React/Tailwind/shadcn/Motion component ideas; selectively adopt patterns only after checking dependency, accessibility and bundle impact.
- [Watermelon UI](https://ui.watermelon.sh/) — broad component and page-block inspiration; avoid importing a second visual language wholesale.
- ReactBits and other interaction galleries may be used for visual inspiration, but no decorative interaction should be adopted without a defined user purpose, reduced-motion behaviour, keyboard support and performance review.

---

## 14. Owner decisions required before implementation can be called complete

The product owner and platform/backend leads must confirm these against the real repository and programme operating model:

1. Which programme(s), cohorts and application windows are live at launch?
2. Which roles and exact capabilities are supported by the identity/access service?
3. Which user actions require institution review, regulator decision or dual control?
4. What is the canonical application, experiment, review, evidence and workspace state enum in the backend?
5. Which authentication/session flow will the web app use, and how will code-server/JupyterHub SSO work?
6. Which application/file-upload service and malware/content scanning flow are authoritative?
7. Which workspace profiles are actually available and approved for each programme/experiment?
8. Which notebook functionality is enabled only after the gate-3 network enforcement and gate-4 JupyterHub prerequisites pass?
9. Which event delivery mechanism exists for asynchronous provisioning and test progress (SSE, WebSocket or polling)?
10. Which audit events, retention rules, export rights and data classifications are returned by the backend?
11. What exact user-facing support route and service-level expectations are available?
12. Which languages and accessibility requirements beyond the WCAG 2.2 AA baseline are in the launch scope?

Do not block the first design-system and application slices on every future capability. Mark unresolved decisions as explicit dependencies and keep the affected controls unavailable until the owner/API confirms them.

---

## 15. Release acceptance summary

Buffr Sandbox frontend is ready for production only when:

- Four experiences have clear boundaries and the correct users can reach them.
- The participant workbench has simple navigation and task-focused pages.
- Application → assessment → onboarding → build → test → evidence → review → conclusion works end-to-end against real APIs.
- Reviewers and decision-makers have distinct capabilities and auditable actions.
- Workspace and notebook interfaces show real provider states and respect compute-plane gates.
- Buffr's supplied typography, colours, spacing and font pipeline are consistently implemented.
- All important pages have accessible loading, empty, error, forbidden and responsive states.
- No client-side check is treated as a security boundary.
- No fabricated data, inactive controls, dead routes or misleading status remains.
- Automated tests and release evidence demonstrate the above.

**Final design test:** A participant should be able to answer “What am I testing, what am I allowed to do, what do I need to do next, and what evidence do I need?” without understanding the underlying infrastructure. A reviewer should be able to answer “What was authorised, what happened, what evidence supports it, what conditions remain and who made each decision?” without reconstructing the history from disconnected screens.
