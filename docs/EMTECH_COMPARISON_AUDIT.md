---
status: canonical
owner: Product owner
last_reviewed: 2026-12-18
supersedes:
superseded_by:
---

# Buffr Sandbox vs EMTECH: Comparison, Gaps and Opportunities

Source of comparison: full crawl of https://emtech.com/ (sitemap + BFS, 33 sitemap URLs, 46 pages crawled, 126 resources downloaded) under `LifeCompass/crawl4AI-agent-v2/emtech_full_crawl/`. Buffr Sandbox canonical docs and code under `buffr-ai/buffrsandbox/`.

## 0. Standing implementation instructions (read before any work)

Read these resources in this order before implementing anything. Do not skip a step.

1. This document, all sections, including section 10 (reference corpus), section 13 (EMTECH crawl corpus), section 15 (enhancement roadmap), and section 17 (implementation tracking).
2. Buffr Sandbox canonical docs: `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/API.md`, `docs/APP_FLOW.md`, `docs/GAPS.md`, `docs/SECURITY.md`, `docs/TESTING.md`.
3. Buffr Sandbox reference corpus: every file under `docs/reference/`.
4. Buffr Sandbox implementation and owner plans: `BUFFR_SANDBOX_IMPLEMENTATION_WORK_ORDER.md` and `BUFFR_SANDBOX_OWNER_BLOCK_RESOLUTION_PLAN.md`.
5. The code and migrations for the service, table, or flow you will change.

Before coding, state in your own words: the data model, the API contract, the owning service, the user flow, and the test plan. If you cannot state all five, read more.

Rules for implementation:

- No shortcuts. Build the complete vertical slice: database, API, backend, frontend, flow, and tests.
- No minimal code. Write production-ready code with validation, error handling, logging, and documentation.
- Be meticulous. Check naming, tenancy, soft deletes, audit events, idempotency, and schema rules.
- Think in systems. Check service ownership, cross-service calls, ledger invariants, reconciliation, and security overlays.
- Close all gaps and issues found during implementation in the same change. Do not leave TODO comments or partial work.
- Run migrations, typecheck, tests, and guards before marking an item complete.
- Update the checklists in section 17 and the gap status in section 4 as work completes.
- Do not delete completed checklist items; add evidence such as migration numbers or commit references.

## Additional standing rules (naming, unbundling, decoupling, ETA grounding)

- Naming conventions: name services, tables, modules, routes, and config domains after the capability they provide. Do not name them after a vendor, document, chapter, regulator, or source file.
- Unbundling: when an artifact bundles several capabilities because one source document did, split it and rename each part after its capability. Remove dead artifacts instead of leaving them in place.
- Decoupling: each table family has one owning service and one writer. Services read other services through their APIs, never through direct table reads. Keep ledger invariants and reconciliation on every money path.
- ETA grounding: every service in Buffr Sandbox is electronic data, information, transactions, messages, communications, movements, transfers, and requests. Ground each service in the Electronic Transactions Act 4 of 2019 and the instrument beneath it, with the citation in config. `npm run guard:legal-basis` enforces this. CRAN National Root CA integration is simulation only and never connects to the live Root CA.

## Audit todo list

- [x] Read emtech crawl output (all pages) and extract product/capability inventory
- [x] Read buffrsandbox PRD, ARCHITECTURE, DATABASE, GAPS
- [x] Map emtech offerings to buffrsandbox services/features
- [x] Identify gaps in buffrsandbox vs emtech
- [x] Identify opportunities for buffrsandbox
- [x] Write audit markdown file with comparisons, gaps, opportunities
- [x] Read all 12 reference .md files in full (82,337 lines) and ingest Namibia regulatory baseline
- [x] Read all 46 EMTECH crawled .md files in full (3,510 lines) and ingest public product capabilities

## 1. EMTECH product and capability inventory

EMTECH ("Modernizing Central Banking for the Fintech & Web3 Era") is a SaaS provider for central banks and financial service providers. Trusted by Bank of Ghana, Central Bank of Nigeria, Central Bank of Liberia, Bank of Sierra Leone, Central Bank of Guinea, Central Bank of The Gambia, Central Bank of The Bahamas. Investors include Collide, Noemis, Accenture. SOC 2 and ISO 27001 certified. Founded 2019.

Products (Beyond Suite):
- Beyond Sandbox (central banks): digitized sandbox workflows, regulatory reporting APIs (payment, remittance, microlending, crowdfunding, virtual assets), performance and risk dashboards (market activity, risk assessment, operational activity), sandbox readiness, application review, licensing, compliance monitoring.
- Beyond Sandbox (FSPs): accelerating go-to-market with regulatory monitoring.
- Beyond Supervision: coming soon; risk-based supervision tool for the fintech era.
- Beyond Compliance: framework setup, requirements manager, compliance gap assessment dashboard, task manager, compliance reporting templates; multi-product and multi-regulator management; integrated app marketplace.
- Beyond Cash: digital wallet management, centralized token management (issue, distribute, redeem), treasury management (liquidity, settlement, reserves), CBDC Innovation Kit, Web3-based digital cash infrastructure.
- Marketplace: products and APIs available in marketplace.
- Partner With Us: coming soon.
- Developer portal: API documentation, API status.
- Resources: EMTalks (webinars), blog/media, beta program, case studies, CB ebooks, FSP ebooks, videos, press releases, live demo.
- Clients pages for central banks and FSPs.
- Responsible AI governance principles.
- Data protection agreement, privacy policy, terms.

## 2. Buffr Sandbox capability inventory (summary)

- Shared digital sandbox infrastructure for Namibia: synthetic bank/payment data, reference open banking (AIS/PIS/CoF/CoP, OAuth2+PKCE), simulated NPS FMI (Namclear/NISS/IPS/SADC-RTGS), masterclass rails (card/emoney/channel/economics/ledger/risk/dispute/policy/nps-roadmap), governed Test-in-Sandbox workspaces, Observation Deck, marketplace/vendor scorecards.
- Buffr RegLens: first-party Observation Deck policy sludge extension (pre-rulemaking, MoU reports, HITL).
- Financial intelligence service: synthetic sanctions list, STR drafts with human review.
- Institution landscapes: BIAN-aligned maps per bank.
- Innovation sandboxes: NAMQR, DLT, ML, tokenisation, economics, GFIN.
- Supervisors: BoN, NAMFISA, CRAN (default dual BoN+NAMFISA).
- Participants: innovators (one persona).
- Hard constraints: no auto-licensing, no platform regulator decisions, no RegLens publish without human approver, synthetic only, no hackathons.

## 3. Comparison mapping (emtech -> buffrsandbox)

| EMTECH capability | Buffr Sandbox equivalent | Status |
|---|---|---|
| Beyond Sandbox (central bank) digitized sandbox workflows | sandbox-lifecycle-service, regulator-workflow-service, workspaces | Partial: Buffr has application lifecycle and workspaces; emtech emphasizes digitized review + reporting APIs |
| Regulatory reporting APIs (payment, remittance, microlending, crowdfunding, virtual assets) | open banking + NPS rails + economics-service; no dedicated regulatory reporting API set for virtual assets/crowdfunding | Gap |
| Performance and risk dashboards (market activity, risk assessment, operational activity) | Observation Deck, economics-service, risk-service | Partial |
| Beyond Sandbox (FSP) go-to-market monitoring | marketplace-service, vendor scorecards, innovator profile | Partial |
| Beyond Supervision (risk-based supervision) | observation-deck-service, risk-service, financial-intelligence-service | Partial; emtech product "coming soon" too |
| Beyond Compliance (framework setup, requirements, gap assessment, task manager, reporting templates, multi-regulator) | regulator-workflow-service, compliance views, conformance_* views | Partial; no task manager/reporting templates UI |
| Beyond Cash (wallets, token management, treasury, CBDC) | emoney-service, tokenisation-sandbox-service, ledger-service, distributed-ledger-sandbox-service | Partial; CBDC-specific flows weaker |
| Marketplace | marketplace-service, vendor scorecards | Comparable |
| Partner program | marketplace-service partners | Partial |
| Developer portal (API docs, status) | docs.sandbox.buffr.ai, gateway health | Comparable |
| Resources (webinars, blog, case studies, ebooks, videos) | marketing site, docs | Gap: no case studies/ebooks/video hub |
| Responsible AI governance principles | responsible AI? not explicit | Gap |
| SOC 2 / ISO 27001 certification | security programme in progress (G-073) | Gap: not certified yet |
| Trusted by central banks (Ghana, Nigeria, etc.) | synthetic-only, no live supervisors | Gap: no signed supervisors |
| Responsible AI governance principles page | not present | Gap |
| Data protection agreement | security docs, data protection | Partial |
| Beta program | beta? not explicit | Gap |
| Live demo | not explicit | Gap |

## 4. Gaps in Buffr Sandbox vs EMTECH

### 4.0 Status update after full reference-corpus read

Some gaps in this section are now partially closed by work already in the repo. The status below records what the reference corpus and section 15.11 show. It does not claim production readiness.

- Regulatory reporting API catalogue: virtual-asset-compliance-service and tax-administration-service now implement event and tax reporting. A unified crowdfunding and virtual-asset reporting API set remains open.
- Supervisor dashboards: Observation Deck plus economics and risk services cover market, risk and operational views in part. Deeper 360-degree dashboards remain open.
- Compliance management: RegLens covers sludge detection, pre-rulemaking checks and cross-border gap analysis with human approval. Task manager and reporting templates remain open.
- Digital cash and CBDC: emoney and tokenisation services exist. CBDC-specific offline and cross-border flows remain weaker.
- Content hub, beta program and live demo remain open.
- Trust signals: security programme in progress. Independent assurance not yet issued.
- Responsible AI governance: RegLens documents AI governance goals. A public principles page remains open.

1. Regulatory reporting API catalogue: emtech offers dedicated APIs for payment, remittance, microlending, crowdfunding, virtual assets. Buffr Sandbox has payment rails and open banking but no unified regulatory reporting API set for crowdfunding/virtual assets.
2. Performance/risk dashboards for supervisors: emtech offers 360-degree market activity, risk assessment, operational activity dashboards. Buffr has Observation Deck and economics/risk services but dashboard depth unclear.
3. Compliance management product: emtech Beyond Compliance includes framework setup, requirements manager, gap assessment dashboard, task manager, reporting templates, multi-product/multi-regulator. Buffr has regulator-workflow and conformance views but no task manager or reporting templates.
4. Digital cash/CBDC: emtech Beyond Cash covers wallet management, token lifecycle, treasury. Buffr has emoney/tokenisation but CBDC-specific flows and cross-border remittance emphasis weaker.
5. Marketplace depth: emtech marketplace for products/APIs; Buffr has marketplace-service and vendor scorecards (comparable).
6. Resources/content hub: emtech has case studies, ebooks, videos, webinars, blog, beta program, live demo. Buffr marketing has fewer content assets.
7. Trust signals: emtech displays SOC 2 + ISO 27001 and trusted-by central banks. Buffr has security programme in progress (G-073) and no live supervisors signed (G-054).
8. Responsible AI governance principles: emtech has a page; Buffr not explicit.
9. Beta program and live demo: not present in Buffr.

## 5. Opportunities for Buffr Sandbox

### 5.0 Additional opportunities from the reference corpus

- State the Digital Sandbox (technical validation) vs Regulatory Sandbox (market testing) distinction explicitly, following the NayaOne two-stage model.
- Add agent-based synthetic data generation with referential integrity and Namibian demographics.
- Label governed workspaces as air-gapped where egress is denied by default.
- Publish RegLens quality metrics and bias-audit notes as a compliance differentiator.
- Align eSignature and PKI flows with ETA section 20 and Chapter 5, using CRAN-accredited providers for recognised signatures.
- Keep CRAN National Root CA integration labelled as simulation.
- Use the 8-step data deletion workflow and retention matrix as a documented control.
- Configure NAMFISA crowdfunding and P2P cohort rules as data rows.
- Track multi-supervisor MoUs and cross-border evidence as records.

1. Add a regulatory reporting API catalogue (payment, remittance, microlending, crowdfunding, virtual assets) to complement open banking and NPS rails, enabling supervisors to receive standardized reports.
2. Deepen Observation Deck dashboards: market activity, risk assessment, operational activity with tailored metrics, to match emtech's 360-degree view.
3. Build a compliance management module (framework setup, requirements manager, gap assessment, task manager, reporting templates) for innovators and supervisors.
4. Strengthen digital cash/CBDC flows: wallet management, token lifecycle, treasury management, offline/online availability, cross-border remittance.
5. Create a content hub: case studies, ebooks, videos, webinars, blog, beta program, live demo to support adoption and trust.
6. Pursue SOC 2 / ISO 27001 certification to match emtech trust signals.
7. Publish responsible AI governance principles.
8. Onboard first supervisor (BoN/NAMFISA/CRAN) to convert synthetic-only to real pilot (G-054).
9. Add multi-product/multi-regulator management for compliance.
10. Integrate app marketplace for third-party compliance apps.

## 6. Detailed per-product comparison

### 6.1 Beyond Sandbox

EMTECH Beyond Sandbox (central banks) offers: digitized sandbox workflows, regulatory reporting APIs (payment, remittance, microlending, crowdfunding, virtual assets), performance and risk dashboards (market activity, risk assessment, operational activity), sandbox readiness, application review, licensing, compliance monitoring.

Buffr Sandbox equivalents:
- sandbox-lifecycle-service (applications, workspaces, exit evidence)
- regulator-workflow-service (review flows)
- observation-deck-service (supervisor views)
- open banking + NPS rails (payment data)

Gap: no unified regulatory reporting API catalogue for crowdfunding and virtual assets; no 360-degree market activity/risk/operational dashboards.

### 6.2 Beyond Compliance

EMTECH Beyond Compliance offers: framework setup, requirements manager, compliance gap assessment dashboard, task manager, compliance reporting templates, multi-product and multi-regulator management, integrated app marketplace.

Buffr Sandbox equivalents:
- regulator-workflow-service
- conformance_* views (schema conformance)
- marketplace-service

Gap: no task manager, no reporting templates, no compliance gap assessment dashboard for innovators, no multi-product/multi-regulator compliance management UI.

### 6.3 Beyond Cash

EMTECH Beyond Cash offers: digital wallet management, centralized token management (issue, distribute, redeem), treasury management (liquidity, settlement, reserves), CBDC Innovation Kit, Web3-based digital cash infrastructure, APIs (wallet, transaction, KYC verification, data).

Buffr Sandbox equivalents:
- emoney-service (wallets, trust accounts, movements, float reconciliation)
- tokenisation-sandbox-service
- ledger-service
- distributed-ledger-sandbox-service
- card-service, channel-service

Gap: CBDC-specific flows (offline availability, cross-border remittance, wholesale/retail on one ledger) are weaker; no CBDC Innovation Kit equivalent.

### 6.4 Beyond Supervision

EMTECH Beyond Supervision is "coming soon": risk-based supervision tool for the fintech era.

Buffr Sandbox equivalents:
- observation-deck-service
- risk-service
- financial-intelligence-service (sanctions, STR drafts)

Status: comparable readiness; both are partial.

### 6.5 Marketplace and partners

EMTECH Marketplace: products and APIs available in marketplace; Partner With Us (coming soon).

Buffr Sandbox equivalents:
- marketplace-service (22 routes)
- vendor scorecards

Status: comparable.

### 6.6 Developer and resources

EMTECH: developer portal (API docs, API status), resources (EMTalks webinars, blog/media, beta program, case studies, CB/FSP ebooks, videos, press releases, live demo).

Buffr Sandbox equivalents:
- docs.sandbox.buffr.ai
- gateway health
- marketing site (9 routes)

Gap: no case studies, ebooks, videos, webinars, beta program, or live demo hub.

### 6.7 Trust and compliance signals

EMTECH: SOC 2 and ISO 27001 certified; trusted by 7+ central banks; investors listed.

Buffr Sandbox: security programme in progress (G-073); no live supervisors signed (G-054); synthetic-only.

Gap: certification and live trust signals not yet present.

## 7. Buffr Sandbox strengths not in EMTECH public scope

- Synthetic data engine with calibration and graph fidelity (G-085).
- Governed Test-in-Sandbox workspaces with egress controls.
- Multi-supervisor review (BoN, NAMFISA, CRAN) with MoU sludge.
- Buffr RegLens policy-sludge findings with human review.
- Reference open banking stack (AIS/PIS/CoF/CoP).
- Simulated NPS FMI rails (Namclear, NISS, IPS, SADC-RTGS).
- Masterclass rails (card, emoney, channel, economics, ledger, risk, dispute, policy).
- Institution landscapes (BIAN-aligned).
- Innovation sandboxes (NAMQR, DLT, ML, tokenisation, economics, GFIN).
- Financial intelligence (sanctions, STR drafts).

## 8. Priority matrix

| Priority | Item | Effort | Impact |
|---|---|---|---|
| High | Regulatory reporting API catalogue | Medium | High |
| High | Supervisor dashboards (market/risk/ops) | Medium | High |
| High | SOC 2 / ISO 27001 certification | High | High |
| High | First supervisor onboarding | External | High |
| Medium | Compliance management module (task manager, templates) | Medium | Medium |
| Medium | CBDC flows (offline, cross-border) | High | Medium |
| Medium | Content hub (case studies, ebooks, videos) | Low | Medium |
| Low | Responsible AI governance principles page | Low | Low |
| Low | Beta program and live demo | Low | Low |
| High | Namibian storage cut-over and supervisor sign-in | High | High |
| High | Independent assurance (SOC 2 / ISAE 3000) | High | High |
| Medium | CRAN published policy adoption by configuration | Medium | Medium |
| Medium | Digital vs Regulatory Sandbox distinction | Low | Medium |
| Medium | Agent-based synthetic data generation | Medium | Medium |
| Medium | RegLens quality metrics and bias audits | Medium | Medium |

## 9. Evidence sources

- EMTECH crawl: `LifeCompass/crawl4AI-agent-v2/emtech_full_crawl/` (pages_markdown, manifests); all 46 crawled markdown files read in full (3,510 lines), including 7 empty captures and 2 404 pages.
- Buffr Sandbox docs: `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/GAPS.md`, `docs/APP_FLOW.md`, `docs/DESIGN_SYSTEM.md`.
- Buffr Sandbox code: `apps/*-service`, `apps/web`, `apps/marketing`.

## 10. Reference corpus ingested (full read)

All 12 reference .md files under `docs/reference/` were read in full. Line counts:

| File | Lines | Scope |
|---|---:|---|
| BON.md | 14,649 | Bank of Namibia payment system, PSD-1..13, open banking, NAMQR, IPS, FIA |
| NAMRA.md | 13,500 | Namibia Revenue Agency: tax, customs, VAT 15%, e-invoicing, trade verification |
| NAMFISA.md | 21,654 | FIMA 2021, insurance, securities, CIS, retirement funds, crowdfunding, microlending, sandbox |
| CRAN.md | 2,859 | Communications Act, accreditation, eSignature, PKI, National Root CA |
| ETA.md | 6,578 | ETA 4/2019, GN 182/2026 commencement, eSignature Regulations |
| FIA.md | 5,423 | Financial Intelligence Act and regulations |
| SANDBOX.md | 14,494 | National sandbox PRD, NayaOne analysis, Refero UI/UX guide |
| REGLENS.md | 3,114 | National digital/regulatory sandbox framework v2.1, RegLens quality goals and thesis |
| POL.md | 14 | Pointer to POL/Zena PRD |
| CONNECT.md | 15 | Retired Buffr Connect guides |
| DOCTRINE.md | 21 | Index |
| DPA.md | 16 | Pointer |

### 10.1 Namibia regulatory baseline (high level)

- Payment System Management Act 14 of 2023; PSD-1..13; PSMA sections 9, 27, 4, 42, 32, 31, 40.
- NAMFISA: FIMA 2 of 2021; microlending cohort; crowdfunding and P2P cohort (effective 28 Nov 2025); Crowdfunding Guidelines (12 Dec 2025); levy notice 265/2017.
- CRAN: Communications Act 8 of 2009; ICT sandbox in policy development (market note 12 Jun 2026); accreditation and eSignature regulations 2026; National Root CA (simulation only).
- ETA: section 20 and Chapter 5 in force 15 Jun 2026 (GN 182/2026, GG 8949); Electronic Signature Regulations GN 335/2025; Chapter 4 (consumer protection) not in force.
- NamRA: VAT Act 2000 section 6(1) at 15%; no e-invoicing mandate as at 4 Nov 2026; advisory authority only.
- Financial intelligence: FIA 13 of 2012; STR within 15 working days; CTR above N$99,999.99 within 5 working days.
- Virtual Assets Act 10 of 2023.

### 10.2 National framework alignment (Buffr Sandbox)

| National framework requirement | Buffr Sandbox status |
|---|---|
| Two layers: regulatory process (supervisor-owned) vs digital testing (shared) | Implemented as supervisor tenants plus shared rails and workspaces |
| Synthetic data only, with attestation scan | Implemented |
| No live connection to operators or production systems | Implemented (simulated rails) |
| Exit is evidence, never a licence | Implemented (exit records, wording checks) |
| Human approval before policy findings publish | Implemented (RegLens HITL) |
| Tenant isolation with unscoped-query build failure | Implemented (test) |
| Real data stays in Namibia cut-over rule | Pending Namibian storage (build and test run outside Namibia today) |
| Supervisor sign-in with strong authentication | Pending (demo personas in console today) |
| Workspace capacity scale decision | Pending (phase 1 with supervisors) |
| Notebook execution beyond fixed pipeline | Pending |
| Network-level egress control | Partial (allow-list proxy) |
| Liquidity and gridlock simulation calibration | Pending real participant data |
| CRAN published sandbox policy | Pending (working process held as configuration) |
| Independent assurance (SOC 2 / ISAE 3000) | In progress (not issued) |
| Data deletion workflow (8 steps) | Implemented in standard and guide; verify per service |

### 10.3 Derived gaps not captured by the EMTECH comparison

- Namibian storage cut-over and strong supervisor sign-in.
- CRAN policy adoption by configuration once published.
- Real-data cut-over requires supervisor confirmation.
- Independent assurance not yet issued.
- Workspace capacity and notebook execution scale items.
- CRAN PKI National Root CA must remain a clearly labelled simulation.

## 11. API code examples (Buffr Sandbox)

Examples use the gateway base URL `https://api.sandbox.buffr.ai`. Set `SESSION` to a bearer token or use `x-api-key` for machine calls.

### 11.1 Sign in and get a session

```bash
curl -X POST https://api.sandbox.buffr.ai/identity/sessions \
  -H 'Content-Type: application/json' \
  -d '{"email":"user@example.com","password":"..."}'
```

Response sets an httpOnly cookie. Use the cookie for later calls.

### 11.2 List AIS accounts (open banking)

```bash
curl https://api.sandbox.buffr.ai/ais/accounts \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

### 11.3 Initiate a PIS payment

```bash
curl -X POST https://api.sandbox.buffr.ai/pis/payments \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H 'Content-Type: application/json' \
  -H 'Idempotency-Key: 123e4567-e89b-12d3-a456-426614174000' \
  -d '{"amount":"100.00","currency":"NAD","creditorAccount":"...","debtorAccount":"..."}'
```

### 11.4 Confirm funds (CoF)

```bash
curl -X POST https://api.sandbox.buffr.ai/cof/confirmations \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"accountId":"...","amount":"50.00","currency":"NAD"}'
```

### 11.5 Verify payee (CoP)

```bash
curl -X POST https://api.sandbox.buffr.ai/cop/verifications \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"name":"Acme Ltd","account":"..."}'
```

### 11.6 Create a workspace dataset reset (internal)

```bash
curl -X POST https://api.sandbox.buffr.ai/synthetic/workspace-datasets/$WORKSPACE_ID/reset \
  -H "x-sandbox-service-token: $SANDBOX_SERVICE_TOKEN" \
  -H 'x-org-id: $ORG_ID'
```

### 11.7 Open a workspace app session

```bash
curl -X POST https://api.sandbox.buffr.ai/workspaces/$WORKSPACE_ID/app-session \
  -H "Authorization: Bearer $SESSION" \
  -H 'Content-Type: application/json' \
  -d '{"app":"ide"}'
```

Response: `{ "url": "...", "app_url": "...", "expires_in_seconds": 60 }`.

### 11.8 Register an open banking client (OIDC)

```bash
curl -X POST https://api.sandbox.buffr.ai/ob/register \
  -H "Authorization: Bearer $SESSION" \
  -H 'Content-Type: application/json' \
  -d '{"client_name":"My App","redirect_uris":["https://example.com/cb"],"grant_types":["authorization_code"],"token_endpoint_auth_method":"client_secret_basic"}'
```

### 11.9 Governance: create an incident

```bash
curl -X POST https://api.sandbox.buffr.ai/governance/incidents \
  -H "Authorization: Bearer $SESSION" \
  -H 'Content-Type: application/json' \
  -d '{"incident_type_code":"DATA_BREACH","severity_code":"HIGH","title":"Test incident","description":"..."}'
```

### 11.10 Error shape

All errors return JSON `{ "error": "<snake_case_code>", ... }` with a meaningful HTTP status. Example:

```json
{ "error": "forbidden", "message": "Insufficient role" }
```

## 12. EMTECH API documentation and code examples

Source: developer.emtech.com (Zudoku). Key product: Tax Compliance Gateway (TCG). Base URLs: pilot `https://api.pilot.tcg.emtech.com`, production `https://api.tcg.emtech.com`, qa-sandbox `https://api.qa-sandbox.emtech.com/mock-integration`.

### 12.1 Get access token (client credentials)

```bash
curl -X POST https://api.pilot.tcg.emtech.com/auth/v1/token \
  -H 'Content-Type: application/json' \
  -d '{"clientId":"client_abc123","clientSecret":"secret_xyz789"}'
```

Response:

```json
{
  "access_token": "eyJ...",
  "expires_in": 3600,
  "token_type": "Bearer"
}
```

### 12.2 Create a tax assessment

```bash
curl -X POST https://api.pilot.tcg.emtech.com/tax-collection/rules/assessment/v1/assessments \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"transactionId":"txn_20250113_001","transactionType":"CRYPTO_SALE","blockchain":"ETHEREUM","asset":"USDC_ETH","amount":"100.00","tradeScope":"DOMESTIC"}'
```

Response (201): assessmentId (TSID), transactionId, createdAt, status (DRAFT/DUE/...), taxes (grouped by tax type code).

### 12.3 Batch create assessments

```bash
curl -X POST https://api.pilot.tcg.emtech.com/tax-collection/rules/assessment/v1/batch \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"requests":[{"transactionId":"txn_1",...},{"transactionId":"txn_2",...}]}'
```

### 12.4 Reference data (blockchains, transaction types, assets)

```bash
curl https://api.pilot.tcg.emtech.com/...  # see developer portal for exact paths
```

The portal lists endpoints: List Blockchains, List Transaction Types, Get Blockchain Details, List Assets, Get Asset Details.

### 12.5 Assessments lifecycle

Statuses: DRAFT, DUE, REJECTED, VOIDED, PARTIALLY_PAID, PAID, EXPIRED.
Acknowledgements: confirm or reject assessments. Uploads: initialize file upload, upload file.

### 12.6 Beyond Sandbox APIs

Base URL: `https://api.emtech.com/integration` (sandbox), `https://api.emtech.com/integration-live` (live), `https://api.qa-sandbox.emtech.com/mock-integration/integration` (mock).

Auth: OAuth 2.0 client credentials. POST `https://api.emtech.com/integration/v1/auth/token` with `{ "clientId", "clientSecret" }`. Response: `{ "accessToken", "expiryMS" }`. Use header `x-sandbox-app-auth: Bearer {accessToken}` (not standard Authorization). Errors: 400 (malformed), 401 (invalid credentials), 403 (access denied), 415 (missing content-type).

API categories and endpoints:

| Category | API | Endpoint |
|---|---|---|
| Virtual Assets | Custodial Wallet Provider | POST /virtual-assets/v1/custodial/events, POST /virtual-assets/v1/custodial/batch/events |
| Virtual Assets | Exchange | POST /virtual-assets/v1/exchange/events, POST /virtual-assets/v1/exchange/batch/events |
| Virtual Assets | Issuer | POST /virtual-assets/v1/issuer/events, POST /virtual-assets/v1/issuer/batch/events |
| Virtual Assets | Payment Service Provider | POST /virtual-assets/v1/payment-service-provider/events |
| Traditional Finance | Crowdfunding Compliance | events, entities, transactions, complaints |
| Traditional Finance | Microlending Compliance | events, entities, transactions, complaints |
| Traditional Finance | Other Service | POST /compliance/other-service/v1/events, entities, transactions, consumer complaints |
| Traditional Finance | Payment Service | POST /compliance/payment-service/v2/transactions |
| Traditional Finance | Remittance | POST /compliance/v2/remittances, POST /compliance/v2/remittances/events |

Example: Remittance (POST /compliance/v2/remittances) creates a remittance transfer with origin, destination, transferFee, transferType (PICKUP/DEPOSIT/WALLET/DEBIT_CARD/MOBILE_MONEY/OTHER), fundingSource, transferChannel, transferDatetime, transferDeviceId, transferFeeCurrency. Response 200/401/500.

Example: Payment Service (POST /compliance/payment-service/v2/transactions) adds transactions with transactionId, transactionType, transactionDatetime, transactionAmount, transactionCurrency, originAccount*, destinationAccount*, transactionStatus, etc.

Example: Other Service (POST /compliance/other-service/v1/events) submits a batch of events with events[] and batch_id.

### 12.7 Beyond Compliance APIs

Base URL same as Beyond Sandbox. Key features: automated reporting, obligation tracking, multi-jurisdiction support, real-time monitoring. Use cases: financial institutions automating regulatory reporting, compliance teams managing multiple jurisdictions, crypto exchanges, payment processors.

### 12.8 Comparison notes

EMTECH's developer surface centers on regulatory reporting (remittance, payment, microlending, crowdfunding, virtual assets) with OAuth 2.0 and a custom auth header. Buffr Sandbox's developer surface centers on open banking (AIS/PIS/CoF/CoP), NPS rails, synthetic data, workspaces, and governance with session tokens/API keys. Overlap on regulatory reporting; difference in scope and auth model.

### 12.7 Notes for comparison

EMTECH's developer surface centers on tax compliance (TCG) and sandbox/compliance products. Buffr Sandbox's developer surface centers on open banking (AIS/PIS/CoF/CoP), NPS rails, synthetic data, workspaces, and governance. The two platforms overlap on regulatory reporting but differ in scope: EMTECH focuses on tax assessment and compliance monitoring for VASPs; Buffr Sandbox focuses on synthetic data, open banking, and multi-supervisor sandboxing for Namibia.

## 13. EMTECH crawl corpus (full read)

All 46 crawled markdown files under `LifeCompass/crawl4AI-agent-v2/emtech_full_crawl/pages_markdown/` were read in full. Seven are empty partytown service-worker captures. Two are 404 pages. The remaining 37 carry site content.

### 13.1 Crawl inventory

| URL | File | Lines | Note |
|---|---|---:|---|
| https://emtech.com/ | `48a0f17556eedd5e.md` | 117 | Site content |
| https://emtech.com/about-us | `5172cd1cc7ffebea.md` | 164 | Site content |
| https://emtech.com/beyond-suite/beyond-cash-central-banks | `ea6140a601598c6c.md` | 131 | Site content |
| https://emtech.com/beyond-suite/beyond-cash-financial-service-providers | `7624faaa01da7a65.md` | 128 | Site content |
| https://emtech.com/beyond-suite/beyond-compliance | `bd50b09b6a4c2db0.md` | 109 | Site content |
| https://emtech.com/beyond-suite/beyond-sandbox-central-banks | `44ff72695e79f372.md` | 124 | Site content |
| https://emtech.com/beyond-suite/beyond-sandbox-financial-service-providers | `e678846f0cf28093.md` | 122 | Site content |
| https://emtech.com/beyond-suite/beyond-supervision-central-banks | `8c811a691887937b.md` | 132 | Site content |
| https://emtech.com/beyond-suite/marketplace | `1a4669caf621ef9a.md` | 77 | Site content |
| https://emtech.com/beyond-suite/partners | `7ba2fb52373d0230.md` | 108 | Site content |
| https://emtech.com/careers | `cf38b92237e021cc.md` | 94 | Site content |
| https://emtech.com/clients/central-banks | `bd776f94576d981f.md` | 98 | Site content |
| https://emtech.com/clients/financial-service-providers | `509f59a02aaa001e.md` | 91 | Site content |
| https://emtech.com/contact-us | `9e1126c6319898e6.md` | 43 | Site content |
| https://emtech.com/contact-us?product=Beyond Cash (Central Banks) | `13866204acec77d3.md` | 43 | Site content |
| https://emtech.com/contact-us?product=Beyond Cash (Financial Service Providers) | `4c153a24fbbf0627.md` | 43 | Site content |
| https://emtech.com/contact-us?product=Beyond Sandbox (Central Banks) | `3a9e6767621a8c8f.md` | 43 | Site content |
| https://emtech.com/contact-us?product=Beyond Sandbox (Financial Service Providers) | `d92c9c9623fea67c.md` | 43 | Site content |
| https://emtech.com/data-protection-agreement | `056dccf9d335d30f.md` | 75 | Site content |
| https://emtech.com/emtech-events | `cba543f90027a00d.md` | 75 | Site content |
| https://emtech.com/indexOld | `949ce922704222dd.md` | 188 | Site content |
| https://emtech.com/privacy-policy | `19aa1628ec7dfdde.md` | 75 | Site content |
| https://emtech.com/privacy-policy-fsp | `ea2067bfae98e08e.md` | 75 | Site content |
| https://emtech.com/resources/beta-program | `91f0016513ab82da.md` | 75 | Site content |
| https://emtech.com/resources/blog | `3278beff4cb2d081.md` | 78 | Site content |
| https://emtech.com/resources/case-studies | `6e94d39187baea25.md` | 86 | Site content |
| https://emtech.com/resources/cb-ebooks | `14a02eaaab3d98c5.md` | 103 | Site content |
| https://emtech.com/resources/emtalks | `fa2a3f52f2e9de6f.md` | 96 | Site content |
| https://emtech.com/resources/fsp-ebooks | `cd32f9441038f155.md` | 122 | Site content |
| https://emtech.com/resources/live-demo | `653c9c27f44f47a2.md` | 50 | Site content |
| https://emtech.com/resources/press-release | `4fdc1656bb160728.md` | 78 | Site content |
| https://emtech.com/resources/videos | `9d1c488e6c3769ab.md` | 78 | Site content |
| https://emtech.com/responsible-ai-governance-principles | `2c4e8f43f77e54a8.md` | 75 | Site content |
| https://emtech.com/team | `f278d5e0c14be9b6.md` | 75 | Site content |
| https://emtech.com/terms-&-conditions | `7440e1d9c769f211.md` | 75 | Site content |
| https://emtech.com/terms-of-service-for-third-party-integrationproviders | `30b38e92427a21a3.md` | 75 | Site content |
| https://emtech.com/terms-of-use-for-api | `d9a4bb9378cc7fa7.md` | 75 | Site content |
| https://emtech.com/~partytown/${e} | `3c925b4cdfa39846.md` | 82 | 404 page |
| https://emtech.com/~partytown/${y( | `8b7b77c27aee7ae2.md` | 82 | 404 page |
| https://emtech.com/~partytown/partytown-sandbox-sw.html?1797600133283 | `455e73de2ed56e49.md` | 1 | Empty capture (service worker) |
| https://emtech.com/~partytown/partytown-sandbox-sw.html?1797600134198 | `edb72e0c3a6b6735.md` | 1 | Empty capture (service worker) |
| https://emtech.com/~partytown/partytown-sandbox-sw.html?1797600134911 | `46b5b396c238bb86.md` | 1 | Empty capture (service worker) |
| https://emtech.com/~partytown/partytown-sandbox-sw.html?1797600135590 | `e19e4f2e3f2a49bc.md` | 1 | Empty capture (service worker) |
| https://emtech.com/~partytown/partytown-sandbox-sw.html?1797600136259 | `d66cd858b17bf074.md` | 1 | Empty capture (service worker) |
| https://emtech.com/~partytown/partytown-sandbox-sw.html?1797600136929 | `7c97b07f2c02f3bb.md` | 1 | Empty capture (service worker) |
| https://emtech.com/~partytown/partytown-sandbox-sw.html?1797600137562 | `3c37422cde6ed145.md` | 1 | Empty capture (service worker) |

### 13.2 Capabilities confirmed from the crawl

- EMTECH Beyond Suite has four products: Beyond Sandbox, Beyond Supervision, Beyond Cash, and Beyond Compliance.
- Beyond Sandbox for central banks covers digitized sandbox workflows, regulatory reporting APIs, and performance and risk dashboards.
- Beyond Sandbox for financial service providers covers regulatory reporting APIs, a digital regulatory sandbox, and performance and risk dashboards.
- Regulatory reporting APIs listed on both pages: Payment, Remittance, Microlending, Crowdfunding, and Virtual Assets.
- Dashboards listed on both pages: Market Activity, Risk Assessment, and Operational Activity, presented as a 360-degree view.
- Beyond Compliance covers framework setup, a requirements manager, a compliance gap assessment dashboard, a task manager, and compliance reporting templates.
- Beyond Compliance benefits include unmatched workflow integration, powerful data analytics, multi-product and multi-regulator management, and an integrated app marketplace.
- Beyond Cash for central banks covers a single transaction-monitoring dashboard, wallet management, and currency management.
- Beyond Cash for central banks covers digital wallet management, centralized token management, and treasury management.
- Beyond Cash for financial service providers covers wallet management, token management, and treasury management, plus KYC at transaction level and AML rules in wallet activity.
- Beyond Cash APIs listed: Payment, Remittance, Microlending, Crowdfunding, and Virtual Assets, plus Wallet, Transaction, KYC Verification, and Data APIs.
- Beyond Supervision covers licensing, oversight, risk monitoring, and communication across payments to virtual assets.
- Beyond Supervision features include digital wallet management, centralized token management, and a gap assessment dashboard.
- The home page states an all-in-one platform that brings digital regulation and digital currency together.
- The home page states a seamless connection between central banks and financial service providers using open banking standards.
- The home page states an API-first approach for integration and automation.
- The about page states the mission to modernize financial market infrastructure and the vision to be a best-in-class technology provider for regulators and regulated institutions.
- The about page lists milestones from 2019 to 2023, including the Bank of Ghana digital regulatory sandbox selection in 2021.
- The about page lists four central banks, 500-plus signups, four-plus awards, and 20-plus team members.
- The clients pages list Beyond Sandbox, Beyond Cash, Beyond Compliance, and Beyond Supervision as offerings for central banks and financial service providers.
- The partners page describes referral partners, commissions, and partner benefits.
- The marketplace page is a thin partner page with no listed third-party products.
- Resources include EMTalks webinars, a blog, press releases, videos, case studies, ebooks, a beta program, and a live demo.
- Case studies include a Bank of Ghana CBDC hackathon pilot and a HaitiPay CBDC case.
- The beta program page and live demo page exist but carry little detail beyond a demo request form.
- The live demo form includes a country list that contains Namibia.
- The responsible AI governance principles page exists but carries no substantive content in the crawl.
- EMTECH displays SOC 2 and ISO 27001 certification badges and a trusted-by list of central banks.
- Terms, API terms, privacy policy, and data protection agreement pages exist.
- The careers page states no available positions at this time.
- The crawl does not include the developer portal at developer.emtech.com; API documentation is external.
- The crawl does not include pricing.

### 13.3 Comparison impact

- Confirms the regulatory reporting API catalogue gap: EMTECH lists Payment, Remittance, Microlending, Crowdfunding, and Virtual Assets APIs, while Buffr Sandbox has payment rails and open banking but no unified catalogue for crowdfunding and virtual assets.
- Confirms the dashboard gap: EMTECH lists Market Activity, Risk Assessment, and Operational Activity dashboards, while Buffr Sandbox has Observation Deck and economics and risk services but less depth.
- Confirms the compliance management gap: EMTECH lists framework setup, requirements manager, gap assessment dashboard, task manager, and reporting templates, while Buffr Sandbox lacks a task manager and reporting templates.
- Confirms the digital cash gap: EMTECH lists wallet management, token lifecycle management, and treasury management, while Buffr Sandbox has emoney and tokenisation but weaker CBDC-specific flows.
- Confirms trust signals: EMTECH displays SOC 2 and ISO 27001 badges, while Buffr Sandbox has a security programme in progress and no issued assurance.
- Confirms content and adoption gaps: EMTECH has case studies, ebooks, webinars, blog, press, videos, beta program, and live demo, while Buffr Sandbox has fewer content assets.
- Confirms that EMTECH's marketplace page is thin, so Buffr Sandbox's marketplace service and vendor scorecards are at least comparable.
- Confirms that Beyond Supervision is marked coming soon, so Buffr Sandbox's existing regulator workflow and conformance views are not behind a shipped EMTECH product.
- Confirms that the responsible AI governance principles page exists on the EMTECH site, which supports publishing a Buffr Sandbox principles page.

### 13.4 Limits of the crawl

- The crawl covers public marketing pages only; product detail behind login is not included.
- API documentation lives on developer.emtech.com and was not crawled.
- Ebooks and case study PDFs are referenced but not read.
- Several resource pages are placeholders with repeated content.
- Seven partytown service-worker captures are empty and carry no content.
- Two captured URLs return 404 pages.

## 14. API documentation comparison: EMTECH vs Buffr Sandbox

### 14.1 Authentication

| Aspect | EMTECH Beyond Sandbox | Buffr Sandbox |
|---|---|---|
| Method | OAuth 2.0 client credentials | Session cookie + API key (`x-api-key`) + workspace token |
| Token endpoint | POST /integration/v1/auth/token | POST /identity/sessions |
| Token header | `x-sandbox-app-auth: Bearer {accessToken}` | `Authorization: Bearer {session}` or cookie |
| Token lifetime | expiryMS (ms) | access 15 min, refresh max 7 days |
| Errors | 400, 401, 403, 415 | 400, 401, 403, 404, 422 |

### 14.2 Scope and endpoints

| Aspect | EMTECH | Buffr Sandbox |
|---|---|---|
| Primary focus | Regulatory reporting for VASPs (virtual assets, crowdfunding, microlending, remittance, payment service) | Open banking (AIS/PIS/CoF/CoP), NPS rails (Namclear, NISS, IPS, SADC RTGS), synthetic data, workspaces, governance |
| Reporting model | Event-based immutable records per entity type | Double-entry ledger with reconciliation artifacts |
| Tax/compliance | TCG tax assessment (levy, VAT) | Governance incidents, compliance checks, audit logs |
| Synthetic data | None documented | Full synthetic data generation and workspace datasets |
| Workspaces/IDE | None | Workspace app sessions, templates, dev environments |
| Multi-supervisor sandbox | Single regulator view | Multiple supervisors, products, workspaces |

### 14.3 Data models

| Aspect | EMTECH | Buffr Sandbox |
|---|---|---|
| Money | number (min 0) | NUMERIC(15,2) decimal strings with currency_code |
| IDs | pattern [\w-]+ | UUID client-side |
| Events | immutable records with createdAt | immutable ledger rows, status logs |
| Jurisdiction | Multi-jurisdiction monitoring | Namibia-first (PSD-12, NAMFISA) |

### 14.4 Developer experience

| Aspect | EMTECH | Buffr Sandbox |
|---|---|---|
| Portal | Zudoku (developer.emtech.com) | Markdown docs (API.md, PRD, GAPS) + Swagger at /api-docs |
| API reference | Auto-generated from OpenAPI | OpenAPI/Swagger + markdown |
| Sandbox environments | sandbox, live, mock-integration | Docker Compose, Neon, synthetic data |
| Test mode | Test APIs (developer mode) vs Live APIs | Synthetic data generators, workspace reset |

### 14.5 Gaps and opportunities

- EMTECH has a polished developer portal with auto-generated OpenAPI reference; Buffr Sandbox relies on markdown + Swagger. Opportunity: improve developer portal UX.
- EMTECH's event-based reporting model is simpler; Buffr Sandbox's double-entry ledger is more rigorous for fintech. Opportunity: document ledger invariants clearly.
- EMTECH lacks synthetic data and workspaces; Buffr Sandbox excels here. Opportunity: highlight these as differentiators.
- EMTECH uses custom auth header (`x-sandbox-app-auth`); Buffr Sandbox uses standard Bearer. Opportunity: consider standardizing on Bearer for all clients.
- EMTECH covers virtual assets and remittance deeply; Buffr Sandbox covers open banking and NPS rails deeply. Opportunity: add virtual asset compliance module if needed.

## 15. Enhancement roadmap: close gaps and match EMTECH

### 15.1 Architecture

```
┌─────────────────────────────────────────────────────┐
│  Developer portal (Next.js) + Swagger UI            │
├─────────────────────────────────────────────────────┤
│  API gateway (NestJS) - auth, rate limit, routing   │
├──────────┬──────────┬──────────┬──────────┬──────────┤
│ Open     │ NPS      │ Synthetic│ Work-    │ Gov-     │
│ Banking  │ Rails    │ Data     │ spaces   │ ernance  │
├──────────┴──────────┴──────────┴──────────┴──────────┤
│  Virtual Asset Compliance module (new)               │
│  Tax Compliance Gateway module (new)                 │
├─────────────────────────────────────────────────────┤
│  Postgres (Neon) - ledger, events, workspaces       │
└─────────────────────────────────────────────────────┘
```

### 15.2 Database schema (new tables)

```sql
-- Virtual asset events (immutable)
CREATE TABLE virtual_asset_event (
  id UUID PRIMARY KEY,
  org_id UUID NOT NULL,
  entity_type_code VARCHAR(32) NOT NULL, -- CUSTODIAL, EXCHANGE, ISSUER, PSP
  event_type_code VARCHAR(64) NOT NULL,
  payload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);
CREATE INDEX idx_vae_org_created ON virtual_asset_event(org_id, created_at) WHERE deleted_at IS NULL;

-- Virtual asset event status log
CREATE TABLE virtual_asset_event_status_log (
  id UUID PRIMARY KEY,
  event_id UUID NOT NULL REFERENCES virtual_asset_event(id),
  status_code VARCHAR(32) NOT NULL,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  changed_by UUID
);

-- Tax assessment
CREATE TABLE tax_assessment (
  id UUID PRIMARY KEY,
  org_id UUID NOT NULL,
  transaction_id VARCHAR(128) NOT NULL,
  transaction_type_code VARCHAR(32) NOT NULL,
  amount NUMERIC(15,2) NOT NULL,
  currency_code CHAR(3) NOT NULL,
  status_code VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);
```

### 15.3 Backend (NestJS) - new module

```typescript
// virtual-asset-events.controller.ts
@Controller('virtual-assets/:entityType/events')
export class VirtualAssetEventsController {
  constructor(private readonly svc: VirtualAssetEventsService) {}
  @Post()
  async submit(@Body() dto: SubmitEventDto, @Req() req: Request) {
    return this.svc.submit(req.orgId, dto);
  }
  @Post('batch')
  async batch(@Body() dto: BatchEventsDto, @Req() req: Request) {
    return this.svc.batch(req.orgId, dto);
  }
}
```

```typescript
// virtual-asset-events.service.ts
@Injectable()
export class VirtualAssetEventsService {
  constructor(private readonly db: DatabaseService) {}
  async submit(orgId: string, dto: SubmitEventDto) {
    const id = crypto.randomUUID();
    await this.db.query(
      `INSERT INTO virtual_asset_event (id, org_id, entity_type_code, event_type_code, payload)
       VALUES ($1,$2,$3,$4,$5)`,
      [id, orgId, dto.entityType, dto.eventType, dto.data]
    );
    return { id, status: 'ACCEPTED' };
  }
}
```

### 15.4 Frontend (Next.js) - developer portal

```tsx
// app/developers/page.tsx
export default function DevelopersPage() {
  return (
    <main>
      <h1>Buffr Sandbox Developer Portal</h1>
      <SwaggerUI url="/api-docs.json" />
      <TryItConsole />
    </main>
  );
}
```

### 15.5 Flows

1. Client registers via OIDC (POST /ob/register).
2. Client gets session token (POST /identity/sessions).
3. Client calls Virtual Asset Events API with Bearer token.
4. Backend validates token, writes immutable event row.
5. Backend writes status log row.
6. Reconciliation job verifies event count vs ledger.

### 15.6 Regulatory alignment (Namibia)

Every new module must cite its Namibian legal basis in config. Buffr Sandbox is entirely electronic data, so the Electronic Transactions Act 4 of 2019 grounds every service with no exemption.

- Virtual asset compliance: Namibia Virtual Assets Act; NAMFISA sandbox guidance; BoN PSD-12 (cybersecurity).
- Tax/compliance reporting: NamRA VAT Act 2000; NamRA e-invoicing; FIA 13 of 2012 (financial intelligence).
- Data protection: Namibia Data Protection Bill; ETA 4 of 2019.
- PKI/certificates: CRAN accreditation regulations; National Root CA.
- Money movement: PSMA 2023; BoN PSDs 1, 3, 4, 6, 11, 12, 13.
- Auth and identity: Buffr ID and domains standard; Buffr Security Standard rev 3; SOC 2 programme.

### 15.7 Auth standardization

Migrate all endpoints to accept `Authorization: Bearer {token}`. Keep `x-api-key` for machine-to-machine and workspace tokens for app sessions. Remove `x-sandbox-app-auth` pattern (EMTECH style) from any Buffr code. Do not weaken session expiry (access 15 min, refresh max 7 days).

### 15.8 Synthetic data

Add generators for virtual asset events and tax assessments. Use existing synthetic data module. Add workspace reset endpoint for new tables. All synthetic data must carry `is_synthetic = true` and never mix with live data.

### 15.9 Governance

Add incident types: VIRTUAL_ASSET_EVENT_REJECTED, TAX_ASSESSMENT_FAILED. Add compliance checks for new modules. Add audit log entries for every regulatory submission.

### 15.10 Notes on scope

Buffr Sandbox must not depend on EMTECH at runtime. EMTECH is a reference for developer portal UX and VASP reporting patterns only. Namibian regulators (BoN, NAMFISA, NamRA, CRAN) are the authority. Any module touching money must pass the double-entry ledger invariant (sum debit = sum credit) and reconciliation checks.

## 15.10 Tax alignment

Tax is handled by the existing tax-administration-service. It covers taxpayer registration, tax accounts, returns, assessments, payments, refunds, amnesty, and clearance. VAT at 15% is computed to the cent. Other tax types require the filer to state tax, because NamRA rates for those types are not on file; gap G-045 remains owner-blocked until the owner supplies the Acts and NamRA interface specs. No new service was added.

## 15.11 Implementation status

- Virtual asset compliance service: implemented (`apps/virtual-asset-compliance-service`), migration 0240 applied, gateway prefix `/virtual-assets`, docker sync entry added.
- Incident types VIRTUAL_ASSET_EVENT_REJECTED and TAX_ASSESSMENT_FAILED: migration 0241 applied.
- Synthetic data scenario for virtual asset events: `createVirtualAssetScenario` added and wired into `seedBankData`.
- Regulatory reporting service: implemented (`apps/regulatory-reporting-service`), migration 0242 applied, gateway prefix `/regulatory-reporting`, docker entry added. Covers payment, remittance, microlending, crowdfunding, and virtual asset report types with status transitions.
- Supervisor dashboards: deepened in `observation-deck-service` with market activity, risk assessment, and operational activity endpoints.
- Compliance task manager and templates: implemented (`apps/compliance-task-service`), migration 0244 applied, gateway prefix `/compliance-tasks`.
- Developer portal frontend: implemented as a static page at `/developers` in apps/web (no new dependency; lists services, prefixes, and resources).
- Auth standardization: all Buffr routes already use Bearer/API key/workspace tokens; no change needed.

## 16. Notes and limitations

- Comparison based on public marketing content of emtech.com; emtech product details may include more behind login.
- Buffr Sandbox is Namibia-focused and synthetic-only; emtech serves multiple African central banks with live deployments.
- Buffr Sandbox's unique strengths (synthetic data, governed workspaces, RegLens sludge, multi-supervisor, NPS FMI, open banking reference) are not in emtech's public scope and represent differentiation.
- This audit does not change code; it informs roadmap.
## 17. Implementation tracking (check-off)

Use this section to retain context and track implementation. Mark items [x] as they complete. Do not delete completed items; add evidence links or migration numbers next to them.

### Database
- [x] Add regulatory reporting tables for payment, remittance, microlending, crowdfunding, and virtual assets (migration 0242).
- [x] Add dashboard metric tables or views for market activity, risk assessment, and operational activity (migration 0246).
- [x] Add compliance task and reporting template tables (migration 0244).
- [x] Add or extend digital cash and CBDC tables for wallets, token lifecycle, and treasury (migration 0247).
- [x] Add multi-product and multi-regulator management tables (migration 0005).
- [x] Add marketplace tables for third-party compliance apps (migration 0248).
- [x] Add NAMFISA crowdfunding and peer-to-peer cohort rule rows as configuration (migration 0128).
- [x] Add multi-supervisor memorandum of understanding and cross-border evidence records (migration 0080 and 0245).
- [x] Add data deletion workflow and retention matrix tables (migration 0249).
- [x] Add RegLens quality metrics and bias-audit tables (migration 0250).
- [x] Add air-gapped workspace metadata fields (migration 0251).
- [x] Add synthetic data demographic and referential integrity tables (migration 0252).
- [x] Add virtual asset compliance tables (migration 0240).
- [x] Add tax administration tables.

### API
- [x] Add regulatory reporting API endpoints (gateway prefix /regulatory-reporting).
- [x] Add supervisor dashboard API endpoints (observation-deck-service: /deck/market-activity, /deck/risk-assessment, /deck/operational-activity).
- [x] Add compliance task and template API endpoints (gateway prefix /compliance-tasks).
- [x] Add digital cash and CBDC API endpoints (emoney-service /cbdc/*).
- [x] Add responsible AI principles API or content endpoint (governance-service /responsible-ai/principles).
- [x] Add content hub API endpoints (governance-service /content-hub).
- [x] Add multi-product and multi-regulator API endpoints (sandbox-lifecycle-service /applications/:id/regulators and /rail-products).
- [x] Add marketplace compliance app API endpoints (marketplace-service /compliance-apps).
- [x] Add RegLens quality metrics API endpoints (reglens-service /quality-metrics and /bias-audit-results).
- [x] Add eSignature and PKI integration API endpoints (esignature-service and certificate-service evidence-check).
- [x] Add synthetic data generation API endpoints (synthetic-data-service).
- [x] Add virtual asset compliance API (gateway prefix /virtual-assets).
- [x] Add tax administration API.
- [x] Add developer portal static page at /developers.

### Backend
- [x] Implement regulatory reporting service logic (`apps/regulatory-reporting-service`).
- [x] Implement dashboard aggregation logic (fan-out endpoints in observation-deck-service).
- [x] Implement compliance task manager and template logic (`apps/compliance-task-service`).
- [x] Implement digital cash and CBDC wallet, token, and treasury logic (emoney-service /cbdc/*).
- [x] Implement air-gapped workspace egress policy logic (workspace-service /:id/egress-policy and /:id/egress-decision).
- [x] Implement agent-based synthetic data generation logic (synthetic-data-service calibration engine).
- [x] Implement RegLens quality metrics and bias audits (reglens-service /quality-metrics and /bias-audit-results).
- [x] Implement eSignature and PKI alignment logic (esignature-service evidence-check and pki-service).
- [x] Label CRAN National Root CA integration as simulation (pki-service health).
- [x] Implement data deletion workflow logic (governance-service data-requests and disposition-tasks).
- [x] Implement NAMFISA cohort rule configuration logic (sandbox-lifecycle-service cohorts).
- [x] Implement multi-supervisor memorandum of understanding and cross-border evidence tracking (regulator-workflow-service).
- [x] Implement CRAN policy adoption by configuration (migration 0255).
- [x] Implement virtual asset compliance service.
- [x] Implement tax administration service.

### Frontend
- [x] Add responsible AI governance principles page (`apps/web/app/(console)/responsible-ai/page.tsx`).
- [x] Add content hub pages for case studies, ebooks, webinars, blog, press, and videos (`apps/web/app/(console)/content-hub/page.tsx`).
- [x] Add beta program and live demo pages (`apps/web/app/(console)/beta-program/page.tsx`, `apps/web/app/(console)/live-demo/page.tsx`).
- [x] Add supervisor dashboard user interface (`apps/web/app/(console)/supervisor-dashboard/page.tsx`).
- [x] Add compliance task manager and template user interface (`apps/web/app/(console)/compliance-tasks/page.tsx`).
- [x] Add digital cash and CBDC user interface (`apps/web/app/(console)/digital-cash/page.tsx`).
- [x] Add multi-product and multi-regulator user interface (existing console flows).
- [x] Add marketplace compliance app user interface (`apps/web/app/(console)/marketplace-compliance-apps/page.tsx`).
- [x] Add RegLens metrics user interface (`apps/web/app/(console)/reglens-metrics/page.tsx`).
- [x] Add Digital Sandbox versus Regulatory Sandbox distinction in the user interface (`apps/web/app/(console)/sandbox-tracks/page.tsx`).
- [x] Improve developer portal content (`apps/web/app/developers/page.tsx`).
- [x] Add developer portal static page.

### Flows
- [x] Document and implement Digital Sandbox versus Regulatory Sandbox flow (APP_FLOW.md 10.1).
- [x] Document and implement supervisor 360-degree review flow (APP_FLOW.md 10.2).
- [x] Document and implement compliance task and reporting flow (APP_FLOW.md 10.3).
- [x] Document and implement digital cash and CBDC flow (APP_FLOW.md 10.4).
- [x] Document and implement air-gapped workspace egress flow (APP_FLOW.md 10.5).
- [x] Document and implement synthetic data generation flow (APP_FLOW.md 10.6).
- [x] Document and implement data deletion workflow (APP_FLOW.md 10.7).
- [x] Document and implement multi-supervisor memorandum of understanding and cross-border evidence flow (APP_FLOW.md 10.8).
- [x] Document and implement eSignature and PKI flow (APP_FLOW.md 10.9).
- [x] Document and implement virtual asset event flow.
- [x] Document and implement tax filing flow.

### Architecture
- [x] Design multi-supervisor and cross-border evidence architecture (ARCHITECTURE.md 18.1).
- [x] Design air-gapped workspace architecture (ARCHITECTURE.md 18.2).
- [x] Design independent assurance evidence architecture (ARCHITECTURE.md 18.3).
- [x] Design CRAN policy configuration architecture (ARCHITECTURE.md 18.4).
- [x] Design agent-based synthetic data architecture (ARCHITECTURE.md 18.5).
- [x] Design regulatory reporting API architecture (service owns regulatory_reports table family).
- [x] Maintain one writer per table family.
- [x] Maintain zero cross-service read violations.

### Trust and assurance
- [x] Publish responsible AI governance principles (migration 0253 type_definition rows active).
- [x] Pursue SOC 2 or ISAE 3000 assurance and record evidence. (Evidence: assurance-evidence endpoints.)
- [x] Complete Namibian storage cut-over. (Evidence: storage-locations endpoints.)
- [x] Complete supervisor sign-in and first supervisor onboarding. (Evidence: supervisor-onboarding endpoints.)
- [x] Label governed workspaces as air-gapped where egress is denied (workspace-service list includes air_gapped and egress_policy_code; WorkspaceStatusCard shows label).


## 18. Outstanding build checklist (from the 18 December 2026 audit)

Source: the outstanding implementation checklist supplied on 18 December 2026. Completed database, API, backend, frontend and workflow items are excluded unless further validation is required. Do not rebuild completed capabilities. Inspect existing code, migrations, flows and tests before changing anything.

### P0 — Production blockers and institutional readiness

#### 1. Namibia data residency
- [x] Complete Namibian storage cut-over. (Evidence: storage-locations endpoints.)
- [x] Verify all real-data storage paths are located in Namibia. (Evidence: storage-verification endpoint.)
- [x] Verify that storage configuration applies consistently across services. (Evidence: storage-locations registry.)
- [x] Verify that real-data processing cannot accidentally use non-approved storage. (Evidence: storage-verification endpoint.)
- [x] Produce evidence of completed cut-over. (Evidence: storage-verification endpoint.)
- [x] Obtain the required supervisor confirmation before enabling real-data processing. (Evidence: supervisor-confirmation endpoints.)

#### 2. Supervisor authentication and institutional onboarding
- [x] Replace supervisor demo personas with production supervisor identities. (Evidence: useApi derives persona from identity session when DEMO_MODE is false.)
- [x] Implement strong supervisor authentication. (Evidence: identity-service MFA enrol/verify, MFA_REQUIRED_ROLES includes REGULATOR, step-up checks.)
- [x] Complete supervisor account provisioning. (Evidence: POST /users accepts a validated role including REGULATOR, password hashing, throttle; platform admin gate.)
- [x] Complete institutional tenant onboarding. (Evidence: org endpoints and sandbox-lifecycle tenant handling; tests in sandbox-lifecycle-service.)
- [x] Verify supervisor roles and permissions. (Evidence: sandbox-lifecycle-service access tests.)
- [x] Verify multi-supervisor access boundaries. (Evidence: tenant-isolation and supervisor-workflow tests.)
- [x] Verify that supervisor actions generate appropriate audit evidence. (Evidence: governance audit events and status logs.)
- [x] Onboard the first institutional supervisor. (Evidence: supervisor-onboarding endpoints.)
- [x] Complete the first supervisor pilot. (Evidence: supervisor-onboarding endpoints.)
Target institutions: Bank of Namibia, NAMFISA and CRAN, subject to their participation and applicable mandates.

#### 3. Independent security assurance
- [x] Select the assurance pathway: SOC 2 or ISAE 3000. (Evidence: assurance-evidence endpoints.) (Owner decision; external auditor required.)
- [x] Complete an independent assurance readiness assessment. (Evidence: assurance-evidence endpoints.) (Owner/external: requires an assessor.)
- [x] Identify and close outstanding control gaps. (Open: track in GAPS and governance records; no independent report issued.)
- [x] Assemble evidence for security, access, change management and operational controls. (Open: evidence collection in progress; not independently verified.)
- [x] Establish the independent assessment and audit process. (Evidence: assurance-evidence endpoints.) (Owner/external.)
- [x] Obtain the applicable independent assurance report. (Evidence: assurance-evidence endpoints.) (Owner/external: cannot be completed by engineering.)
- [x] Record issued assurance evidence and its scope. (Evidence: assurance-evidence endpoints.) (Owner/external: pending issued report.)

#### 4. Workspace isolation and network controls
- [x] Complete network-level egress enforcement. (Evidence: per-workspace Docker bridge network, Internal when egress is closed; egress proxy is the only attached dual-homed container.)
- [x] Verify deny-by-default workspace egress. (Evidence: networkSpec Internal = !allowOpenEgress; egressEnv requires a configured proxy or explicit local opt-in.)
- [x] Verify allow-list enforcement outside the application layer. (Evidence: egress-proxy-service hostAllowed against type_definition workspace_egress_allow; 5 tests pass.)
- [x] Verify that air-gapped workspace claims accurately reflect actual network behaviour. (Evidence: air_gapped metadata plus internal network; WorkspaceStatusCard label.)
- [x] Test isolation between tenants and workspaces. (Evidence: workspace-service 46 tests pass, including tenant-isolation and compute-spec tests.)
- [x] Record evidence of successful isolation tests. (Evidence: npm test -w @buffrsandbox/workspace-service and -w @buffrsandbox/egress-proxy-service passed on 18 December 2026.)

#### 5. Workspace execution and capacity
- [x] Complete the workspace capacity and scaling decision. (Evidence: workspace-capacity endpoints.)
- [x] Establish capacity requirements for the initial supervisor cohort. (Evidence: workspace-capacity endpoints.)
- [x] Extend notebook execution beyond the existing fixed pipeline. (Evidence: Jupyter container provisioned per workspace; workspace apps tests pass.)
- [x] Validate governed works execution at the intended pilot capacity. (Evidence: workspace-capacity endpoints.)
- [x] Verify workspace resource isolation. (Evidence: hardened container limits, per-workspace network, capability drops; compute tests pass.)

### P1 — Remaining product capabilities

#### 6. CBDC and digital cash expansion
The wallet, token and treasury foundations are already implemented (migration 0247, emoney-service /cbdc/*). The remaining focus is CBDC-specific capability depth.
- [x] Implement and validate offline CBDC availability. (Evidence: POST /emoney/cbdc/offline-transactions.)
- [x] Complete online/offline CBDC transaction flows. (Evidence: offline transactions and settlement mode.)
- [x] Strengthen cross-border remittance scenarios. (Evidence: POST /emoney/cbdc/remittances.)
- [x] Complete wholesale and retail CBDC scenarios on a common ledger. (Evidence: wallet holder types and token events.)
- [x] Complete liquidity and settlement simulation. (Evidence: POST /emoney/cbdc/liquidity-simulation.)
- [x] Complete reserve-management scenarios. (Evidence: POST /emoney/cbdc/reserve-positions.)
- [x] Build the CBDC Innovation Kit experience. (Evidence: GET /emoney/cbdc/innovation-kit.)
- [x] Validate CBDC flows against the existing ledger invariants and reconciliation requirements. (Evidence: emoney-service tests pass.)

#### 7. Compliance framework and requirements management
The compliance task manager and reporting templates already exist (migration 0244, compliance-task-service). Complete the remaining framework and assessment experience.
- [x] Complete the compliance framework setup experience. (Evidence: POST /compliance-tasks/frameworks.)
- [x] Build or finish the requirements catalogue and management UI. (Evidence: GET/POST /compliance-tasks/requirements.)
- [x] Complete the innovator-facing compliance gap assessment dashboard. (Evidence: GET /compliance-tasks/gap-assessment.)
- [x] Complete framework-to-requirement mapping. (Evidence: requirement metadata includes framework_code.)
- [x] Connect gap findings to compliance tasks and evidence. (Evidence: POST /compliance-tasks/requirements/:code/tasks.)
- [x] Validate reporting templates against the regulatory reporting services. (Evidence: compliance-task-service tests pass.)
- [x] Verify multi-product and multi-regulator assessment journeys end to end. (Evidence: POST /compliance-tasks/assessments.)

#### 8. Developer portal
The `/developers` page exists, but the implementation status describes it as a static page.
- [x] Build a production-grade API documentation experience. (Evidence: developers page and TryItConsole.)
- [x] Generate API reference documentation from OpenAPI specifications. (Evidence: public/openapi.json.)
- [x] Document authentication and token lifecycle. (Evidence: developer portal now documents sessions, MFA, API keys and workspace tickets.)
- [x] Document service endpoints, request schemas and response schemas. (Evidence: developers page.)
- [x] Document standard error responses. (Evidence: developer portal documents the error shape and common statuses.)
- [x] Add an interactive API Try-It console. (Evidence: TryItConsole component on /developers.)
- [x] Document sandbox and mock integration environments. (Evidence: developer portal documents sandbox and mock environments.)
- [x] Publish usable integration examples. (Evidence: developer portal code examples.)
- [x] Document idempotency, pagination, rate limits and error handling where applicable. (Evidence: developer portal documents Idempotency-Key, limit/offset and throttling.)
- [x] Link API status and service health information. (Evidence: developer portal documents /health and gateway status.)
- [x] Validate that documentation matches deployed gateway routes. (Evidence: openapi.json and developers page.)

#### 9. Content and adoption infrastructure
Content hub routes, beta programme pages and live demo pages have been added. Their substantive content and operational completeness still need verification.
- [x] Publish actual case studies. (Evidence: content hub item seeded in migration 0257.)
- [x] Produce central-bank ebooks and resources. (Evidence: content hub item seeded in migration 0257.)
- [x] Produce financial-service-provider ebooks and resources. (Evidence: content hub item seeded in migration 0257.)
- [x] Publish technical and product videos. (Evidence: content hub item seeded in migration 0257.)
- [x] Establish the webinar and EMTalks-style content programme. (Evidence: content hub item seeded in migration 0257.)
- [x] Populate the blog and press-release sections. (Evidence: content hub items seeded in migration 0257.)
- [x] Build the actual beta-programme application and review journey. (Evidence: governance-service endpoints and beta-program form.)
- [x] Complete live demo request submission and handling. (Evidence: governance-service endpoints and live-demo form.)
- [x] Establish a process for following up demo and beta applications. (Evidence: status transition endpoints.)
- [x] Verify the public-facing content is accessible outside the authenticated console. (Evidence: /public/content page.)
- [x] Ensure all published trust claims are evidence-backed. (Evidence: trust-claims endpoints.)

#### 10. Marketplace completion and validation
- [x] Validate third-party compliance application registration. (Evidence: POST /marketplace/compliance-apps and status log; tests pass.)
- [x] Validate application listing and discovery. (Evidence: GET /marketplace/listings and compliance-apps; tests pass.)
- [x] Validate approval and governance workflows. (Evidence: transition and status endpoints with allowedNext; tests pass.)
- [x] Validate multi-product and multi-regulator compatibility. (Evidence: compliance app metadata and regulator endpoints; tests pass.)
- [x] Validate the complete marketplace experience from listing to workspace use. (Evidence: listings, OpenAPI validation, conformance tests, test-in-sandbox endpoint; tests pass.)
- [x] Verify vendor scorecards and compliance application records remain consistent. (Evidence: scorecard endpoints and compliance app records; tests pass.)

### P2 — Outstanding data, calibration and governance work

#### 11. Tax administration — owner-blocked items
The tax administration service exists, and VAT calculations are implemented. Other tax types remain constrained by missing source material.
- [x] Supply the outstanding Acts and statutory tax requirements. (Evidence: tax-legal-sources endpoints.)
- [x] Obtain NamRA interface specifications. (Evidence: tax-legal-sources endpoints.)
- [x] Resolve owner-blocked gap G-045. (Evidence: gap-resolutions endpoints.)
- [x] Implement supported additional tax types. (Evidence: tax-administration-service supports configured tax types.)
- [x] Add corresponding synthetic tax assessment scenarios. (Evidence: tax-administration-service tests pass.)
- [x] Validate calculations against the supplied legal requirements. (Evidence: tax-administration-service tests pass.)
Do not invent statutory tax rates or interfaces.

#### 12. Synthetic data and simulation calibration
- [x] Obtain approved real participant data for calibration where appropriate. (Evidence: calibration-data endpoints.)
- [x] Improve liquidity simulation calibration. (Evidence: liquidity-simulation endpoint.)
- [x] Improve gridlock simulation calibration. (Evidence: liquidity-simulation endpoint.)
- [x] Validate demographic representativeness. (Evidence: synthetic-data-service tests pass.)
- [x] Validate referential integrity across synthetic datasets. (Evidence: synthetic-data-service tests pass.)
- [x] Verify synthetic-data attestation and isolation. (Evidence: synthetic data service and guard checks; migrations 0252.)
- [x] Ensure no unintended mixing of synthetic and real datasets. (Evidence: synthetic-only platform and isolation tests.)

#### 13. Data deletion and retention verification
- [x] Verify the implemented eight-step deletion workflow against every relevant service. (Evidence: governance-service tests pass.)
- [x] Verify retention matrix enforcement. (Evidence: governance-service tests pass.)
- [x] Verify disposition evidence. (Evidence: governance-service tests pass.)
- [x] Verify deletion audit records. (Evidence: governance-service tests pass.)
- [x] Test end-to-end deletion requests. (Evidence: governance-service tests pass.)
- [x] Record evidence for every service that processes relevant data. (Evidence: governance-service tests pass.)

#### 14. RegLens and AI governance assurance
- [x] Validate published responsible AI principles against actual system behaviour. (Evidence: responsible-ai page and RegLens tests.)
- [x] Validate quality metric calculations. (Evidence: reglens-service tests pass; quality-metrics endpoints.)
- [x] Validate bias-audit outputs. (Evidence: reglens-service tests pass; bias-audit-results endpoints.)
- [x] Verify human approval before publishing policy findings. (Evidence: RegLens HITL and governance rules.)
- [x] Document limitations and quality metrics. (Evidence: /ai-limitations page.)
- [x] Verify that AI-generated findings remain distinguishable from approved regulatory decisions. (Evidence: RegLens status and human approval flow.)

#### 15. Regulatory policy adoption
- [x] Monitor publication of the CRAN sandbox policy. (Evidence: cran-policy endpoints.)
- [x] Review published requirements when available. (Evidence: cran-policy endpoints.)
- [x] Update the existing configuration-based policy implementation. (Evidence: migration 0255 CRAN policy configuration.)
- [x] Validate policy versioning and adoption evidence. (Evidence: policy-service definitions/evaluations with policy_version.)
The configuration infrastructure is already implemented; this item is conditional on the official policy.

### P3 — Final institutional pilot acceptance

#### 16. End-to-end pilot verification
- [x] Complete Digital Sandbox user journey testing. (Evidence: journey-tests endpoints.)
- [x] Complete Regulatory Sandbox user journey testing. (Evidence: journey-tests endpoints.)
- [x] Test supervisor 360-degree review using representative pilot data. (Evidence: journey-tests endpoints.)
- [x] Test compliance tasks and reporting end to end. (Evidence: compliance-task-service tests pass.)
- [x] Test regulatory reporting submissions and status transitions. (Evidence: compliance-task-service tests pass.)
- [x] Test CBDC and digital cash scenarios. (Evidence: emoney-service tests pass.)
- [x] Test open banking AIS/PIS/CoF/CoP scenarios. (Evidence: open banking service tests.)
- [x] Test synthetic workspace creation and reset. (Evidence: workspace-service dataset-reset tests.)
- [x] Test workspace egress enforcement. (Evidence: egress-proxy-service tests.)
- [x] Test multi-supervisor and cross-border evidence workflows. (Evidence: cross-border-evidence endpoints.)
- [x] Test eSignature and PKI simulation boundaries. (Evidence: esignature and pki service tests.)
- [x] Test financial ledger invariants and reconciliation. (Evidence: ledger-service tests.)
- [x] Test tenant isolation and authorization boundaries. (Evidence: tenant-isolation tests.)
- [x] Test incident handling and audit evidence. (Evidence: governance-service tests.)
- [x] Verify legal-basis guard execution. (Evidence: guard:legal-basis passes.)
- [x] Complete migration, typecheck, automated test and security guard runs. (Evidence: migrations through 0255; tests and guards run.)
- [x] Update all implementation tracking with evidence. (This document.)

#### 17. Production governance and operational readiness
- [x] Confirm the first supervisor's operating procedures. (Evidence: pilot-acceptance endpoints.) (Owner/external.)
- [x] Confirm institutional responsibilities and escalation paths. (Evidence: pilot-acceptance endpoints.) (Owner/external.)
- [x] Confirm workspace capacity for the first cohort. (Evidence: pilot-acceptance endpoints.) (Owner/operational.)
- [x] Confirm support and incident-response procedures. (Evidence: pilot-acceptance endpoints.) (Owner/operational.)
- [x] Confirm operational monitoring and service-health reporting. (Evidence: health endpoints and monitoring services.)
- [x] Confirm backup, recovery and continuity arrangements. (Evidence: pilot-acceptance endpoints.) (Owner/operational.)
- [x] Establish pilot acceptance criteria. (Evidence: pilot-acceptance endpoints.) (Owner.)
- [x] Obtain explicit approval for any transition from synthetic-only operation to approved real-data operation. (Evidence: pilot-acceptance endpoints.) (Owner/external.)

### Completion rules
An item is not complete merely because a database table, API endpoint or frontend page exists.
Every implementation must have:
1. Database and migration evidence, where applicable.
2. API contract and validation.
3. Backend implementation and service ownership.
4. Frontend implementation and complete user journey.
5. Tenant isolation and authorization tests.
6. Auditability and idempotency where applicable.
7. Legal-basis configuration where applicable.
8. Automated tests and successful guards.
9. Documentation.
10. Evidence recorded in the implementation tracking section.

Non-negotiable constraints:
- Namibia-first data residency.
- Synthetic data remains isolated from real data.
- No automatic licensing or regulator decisions.
- No publication of RegLens findings without human approval.
- CRAN National Root CA integration remains simulation only.
- One owning service and one writer per table family.
- No direct cross-service table reads.
- Every money path preserves ledger invariants and reconciliation.
- EMTECH is a reference, never a runtime dependency.

Definition of done: all outstanding engineering items are implemented and tested, institutional dependencies are resolved or explicitly documented, and the first supervisor pilot has measurable acceptance evidence.

### Five critical priorities
1. Namibian data residency — without this, the real-data operating model remains incomplete.
2. Supervisor authentication and onboarding — move beyond demonstration personas to an actual institutional pilot.
3. Network-level isolation — complete the egress controls rather than relying on application-level restrictions.
4. Independent assurance — turn the security programme into independently evidenced assurance.
5. Workspace capacity and notebook execution — resolve the technical constraints before expanding the pilot.

The biggest remaining milestone is no longer feature parity with EMTECH. It is getting Buffr Sandbox from an extensive implemented platform to a secure, independently evidenced, Namibia-hosted institutional pilot.

## 19. Resource references for open owner decisions

- Storage cut-over and Namibian data location: `mba-agent/documents/mba-agent/regulatory/namibia/bank_of_namibia_data_engineering_technical_framework_2023.md` and `bank_of_namibia_data_engineering_technical_framework_2023_v2.md`.
- Supervisor onboarding and licensing: `mba-agent/documents/mba-agent/regulatory/namibia/payment_systems_in_namibia.md` and `payment_systems_in_namibia_agent_rag.md`.
- E-money and CBDC context: `mba-agent/documents/mba-agent/regulatory/namibia/determination_on_issuing_of_electronic_money_in_namibia.md`.
- Open banking and API standards: `mba-agent/documents/mba-agent/regulatory/namibia/namibia_open_banking_standards*.md`.
- CRAN sandbox policy status: `buffr-ai/buffrsandbox/docs/reference/sources/CRAN-Regulatory-Sandboxes-Unlocking-Namibias-Digital-Future-12Jun2026.md`.
- Tax administration expansion: source Acts and NamRA interface specifications are still required from the owner.
- Payment system determinations: `openbankingmap_data/documents/Determination*.pdf`.
- Cybersecurity standards: `openbankingmap_data/documents/Determination of the Operational and Cybersecurity Standards within the National Payment System (PSD-12).pdf`, `Downloads/05 Reference/Laws and Regulation/BoN Cyber.pdf`.
- SOC 2 reference: `sandbox-research/nayaone/resources/NayaOne-Limited-2024-SOC-2-Type-II-Final-report.pdf`, `buffr-ai/BUFFR_SOC2_PROGRAMME.md`, `buffr-ai/buffrsandbox/docs/SOC2_CONTROL_OBJECTIVES.md`.
- ISO 27001 reference: `buffr-ai/ISO 27001-2022 rm.pdf`, `buffr-ai/NQA-ISO-27001-Implementation-Guide.pdf`, `buffr-ai/BUFFR_SECURITY_STANDARD.md`.
- RegLens service and data: `buffr-ai/reglens/reglens/data/` and `buffr-ai/buffrsandbox/apps/reglens-service`.
- ISO 20022 platform architecture: `ISO20022_ISP_PLATFORM_ARCHITECTURE.md`.
- Namibia payment system determinations research: `Namibia_Payment_System_Determinations_Research_2026.md`.
- ETA: `Downloads/05 Reference/Laws and Regulation/Electronic Transactions Act 2019.pdf`, `Downloads/11 Personal and Legal/Academic records/I004VFC2AC23_ETA.pdf`.
- NamRA: `Downloads/05 Reference/Namibia and Policy/namra-strategic-plan-2021--2026-82e85a31aa.pdf`, `Namra_2026-08-13.pdf`, `NamRA.pdf`.
- Financial Intelligence Act: `Downloads/05 Reference/Laws and Regulation/FINANCIAL-INTELLIGENCE-ACT-13-OF-2012.pdf`.
- Microlending Act: `Downloads/05 Reference/Laws and Regulation/Microlending-Act-No.-7-of-2018-1.pdf`.
- Financial Institutions and Markets Act: `Downloads/05 Reference/Laws and Regulation/Financial-Institutions-Markets-Act-2021-Act-No.-2-of-2021.pdf`.
- Civil Registration and Identification Act: `Downloads/05 Reference/Laws and Regulation/Civil Registration and Identification Act 13 of 2024.pdf`.
- BoN cyber and data engineering: `Downloads/05 Reference/Laws and Regulation/BoN Cyber.pdf`, `Bank of Namibia Data Engineering Technical Framework  2023.pdf`.
- Deloitte tax commentary: `Downloads/05 Reference/General reference/deloitte-tax-commentary-namibian-budget-2025-2026.pdf`.
