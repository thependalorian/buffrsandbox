---
status: canonical
owner: Product owner
last_reviewed: 2026-10-14
supersedes:
superseded_by:
---

# UX_FLOWS

The primary journeys of Buffr Sandbox. Each one names its steps, states, permission boundary, the data it writes, the audit event and the acceptance criteria. Screen-level design: `docs/DESIGN_SYSTEM.md`. Implemented console routes are under `apps/web/app/(console)/`; marketing pages under `apps/marketing/app/`. A journey is shipped when its acceptance criteria pass; this file does not say which are shipped (see `docs/IMPLEMENTATION_PLAN.md` phase 9 and the gap register).

All journeys use synthetic data, show copy from `lib/copy/`, and never state that exit grants a licence.

## 1. Innovator application

**Actor:** INNOVATOR_USER. **Surfaces:** marketing /apply, console /apply, /lifecycle.

**Steps**
1. Read eligibility and requirements (marketing /eligibility)
2. Sign in, create a draft application (title, form payload)
3. Provide each requirement as evidence (source URI and file hash)
4. Submit; SLA clock starts
5. Respond to information requests
6. See status, regulator assignments and the decision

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

## 2. Regulator review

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

## 3. Multi-supervisor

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

## 4. Workspace

**Actor:** INNOVATOR_USER. **Surfaces:** console /workspaces, /credentials.

**Steps**
1. Request a workspace for an application and a dataset bundle
2. Wait for PROVISIONING to READY
3. Open the workspace; receive scoped API credentials
4. Work inside the isolated container
5. Idle warning, then suspend; reset on request; emergency stop

- **Success state:** READY with endpoint, credentials and expiry shown once.
- **Loading state:** Provisioning progress with state.
- **Empty state:** No workspace: explain limits and offer Request.
- **Error state:** Provision failure shows the reason and a retry; abandoned workspaces are swept.
- **Permission boundary:** Workspace bound to one organisation; egress is default-deny; credentials scoped to the workspace.
- **Data written:** workspaces, workspace_status_log, workspace_usage_event, egress_decision_log, workspace_reset_events, api_keys.
- **Audit events:** workspace.provisioned, workspace.reset, egress.decision.

**Acceptance criteria**
- Outbound request to a non-allow-listed host is denied and logged
- Idle workspace is suspended
- Credentials stop working at expiry

## 5. Open banking test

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

## 6. Payment rail test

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

## 7. DPI identity and consent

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

## 8. RegLens sludge review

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

## 9. Marketplace vendor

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

## 10. Evidence pack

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

## 11. Exit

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

## 12. Operator and admin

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
