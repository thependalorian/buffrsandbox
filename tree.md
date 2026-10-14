---
status: generated
owner: Platform lead
last_reviewed: 2026-10-14
supersedes:
superseded_by: 
---

# Repository tree

Generated 2026-10-14 with `tree -a --dirsfirst`, full depth. Excluded: node_modules, .git, .next, dist, .turbo, coverage.

```text
.
├── .claude
│   ├── skills
│   │   └── buffr-sandbox-frontend
│   │       ├── references
│   │       │   ├── component-inventory.md
│   │       │   ├── journeys.md
│   │       │   └── verification-checklist.md
│   │       └── SKILL.md
│   ├── scheduled_tasks.lock
│   └── settings.local.json
├── .freebuff
│   └── project-id
├── .githooks
│   └── pre-commit
├── .github
│   ├── workflows
│   │   └── secret-scan.yml
│   └── dependabot.yml
├── .impeccable
│   ├── critique
│   │   ├── 2026-09-07T17-13-08Z__apps-marketing-app-page-tsx.md
│   │   └── 2026-09-07T17-13-08Z__apps-web-app-console-page-tsx.md
│   └── live
│       ├── annotations
│       └── sessions
├── apps
│   ├── ais-service
│   │   ├── src
│   │   │   └── main.ts
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── atm-service
│   │   ├── src
│   │   │   └── main.ts
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── audit-service
│   │   ├── src
│   │   │   └── main.ts
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── bank-simulator-service
│   │   ├── src
│   │   │   ├── main.test.ts
│   │   │   └── main.ts
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── buffr-reglens-service
│   │   ├── src
│   │   │   ├── lifecycle.test.ts
│   │   │   └── main.ts
│   │   ├── Dockerfile
│   │   ├── README.md
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── card-service
│   │   ├── src
│   │   │   └── main.ts
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── certificate-service
│   │   ├── src
│   │   │   └── main.ts
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── channel-service
│   │   ├── src
│   │   │   └── main.ts
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── cof-service
│   │   ├── src
│   │   │   └── main.ts
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── consent-manager-service
│   │   ├── src
│   │   │   └── main.ts
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── cop-service
│   │   ├── src
│   │   │   └── main.ts
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── digital-id-service
│   │   ├── src
│   │   │   └── main.ts
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── dispute-service
│   │   ├── src
│   │   │   └── main.ts
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── distributed-ledger-sandbox-service
│   │   ├── src
│   │   │   └── main.ts
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── economics-service
│   │   ├── src
│   │   │   └── main.ts
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── egress-proxy-service
│   │   ├── src
│   │   │   └── main.ts
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── emoney-service
│   │   ├── src
│   │   │   └── main.ts
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── esignature-service
│   │   ├── src
│   │   │   └── main.ts
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── financial-intelligence-service
│   │   ├── src
│   │   │   ├── main.ts
│   │   │   ├── matching.test.ts
│   │   │   └── matching.ts
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── gateway
│   │   ├── src
│   │   │   └── main.ts
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── identity-service
│   │   ├── src
│   │   │   ├── auth-flows.test.ts
│   │   │   └── main.ts
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── infrastructure-service
│   │   ├── src
│   │   │   └── main.ts
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── institution-service
│   │   ├── src
│   │   │   └── main.ts
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── ips-service
│   │   ├── src
│   │   │   └── main.ts
│   │   ├── Dockerfile
│   │   ├── README.md
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── key-management-service
│   │   ├── src
│   │   │   ├── keyring.test.ts
│   │   │   ├── keyring.ts
│   │   │   └── main.ts
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── ledger-service
│   │   ├── src
│   │   │   └── main.ts
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── marketing
│   │   ├── .vercel
│   │   │   ├── README.txt
│   │   │   └── project.json
│   │   ├── app
│   │   │   ├── apply
│   │   │   │   └── page.tsx
│   │   │   ├── eligibility
│   │   │   │   └── page.tsx
│   │   │   ├── for
│   │   │   │   ├── banks
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── innovators
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── regulators
│   │   │   │   │   └── page.tsx
│   │   │   │   └── vendors
│   │   │   │       └── page.tsx
│   │   │   ├── how-it-works
│   │   │   │   └── page.tsx
│   │   │   ├── news
│   │   │   │   └── page.tsx
│   │   │   ├── open-banking
│   │   │   │   └── page.tsx
│   │   │   ├── partners
│   │   │   │   └── page.tsx
│   │   │   ├── privacy
│   │   │   │   └── page.tsx
│   │   │   ├── reglens
│   │   │   │   └── page.tsx
│   │   │   ├── resources
│   │   │   │   └── page.tsx
│   │   │   ├── sandbox
│   │   │   │   ├── data
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── digital
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── marketplace
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── observation
│   │   │   │   │   └── page.tsx
│   │   │   │   └── page.tsx
│   │   │   ├── success-stories
│   │   │   │   └── page.tsx
│   │   │   ├── terms
│   │   │   │   └── page.tsx
│   │   │   ├── error.tsx
│   │   │   ├── globals.css
│   │   │   ├── icon.png
│   │   │   ├── layout.tsx
│   │   │   ├── not-found.tsx
│   │   │   ├── page.tsx
│   │   │   ├── robots.ts
│   │   │   └── sitemap.ts
│   │   ├── components
│   │   │   ├── marketing
│   │   │   │   └── visuals.tsx
│   │   │   ├── ApplyFocusCard.tsx
│   │   │   ├── BrandLogo.tsx
│   │   │   ├── CookieConsent.tsx
│   │   │   └── SiteChrome.tsx
│   │   ├── lib
│   │   │   └── urls.ts
│   │   ├── public
│   │   │   ├── .well-known
│   │   │   │   └── security.txt
│   │   │   ├── brand
│   │   │   │   ├── logo-buffr-sandbox.jpeg
│   │   │   │   └── logo-buffr-sandbox.png
│   │   │   └── screenshots
│   │   │       ├── console-home.jpg
│   │   │       └── observation-deck.png
│   │   ├── .env.local
│   │   ├── .env.local.example
│   │   ├── .gitignore
│   │   ├── next-env.d.ts
│   │   ├── next.config.js
│   │   ├── package.json
│   │   ├── postcss.config.js
│   │   ├── tsconfig.json
│   │   └── tsconfig.tsbuildinfo
│   ├── marketplace-service
│   │   ├── src
│   │   │   └── main.ts
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── ml-sandbox-service
│   │   ├── src
│   │   │   └── main.ts
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── namclear-service
│   │   ├── src
│   │   │   └── main.ts
│   │   ├── Dockerfile
│   │   ├── README.md
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── namibia-qr-service
│   │   ├── src
│   │   │   └── main.ts
│   │   ├── Dockerfile
│   │   ├── README.md
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── niss-service
│   │   ├── src
│   │   │   ├── liquidity.test.ts
│   │   │   ├── liquidity.ts
│   │   │   └── main.ts
│   │   ├── Dockerfile
│   │   ├── README.md
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── notification-service
│   │   ├── src
│   │   │   └── main.ts
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── nps-roadmap-service
│   │   ├── src
│   │   │   └── main.ts
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── observation-deck-service
│   │   ├── src
│   │   │   └── main.ts
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── open-banking-service
│   │   ├── src
│   │   │   └── main.ts
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── pis-service
│   │   ├── src
│   │   │   └── main.ts
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── pki-service
│   │   ├── src
│   │   │   └── main.ts
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── policy-service
│   │   ├── src
│   │   │   ├── main.ts
│   │   │   ├── microlending.test.ts
│   │   │   └── microlending.ts
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── regulator-workflow-service
│   │   ├── src
│   │   │   └── main.ts
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── regulatory-status-service
│   │   ├── src
│   │   │   └── main.ts
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── risk-service
│   │   ├── src
│   │   │   └── main.ts
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── sadc-rtgs-service
│   │   ├── src
│   │   │   └── main.ts
│   │   ├── Dockerfile
│   │   ├── README.md
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── sandbox-lifecycle-service
│   │   ├── src
│   │   │   └── main.ts
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── synthetic-data-service
│   │   ├── src
│   │   │   ├── main.ts
│   │   │   └── seed.ts
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── tokenisation-sandbox-service
│   │   ├── src
│   │   │   └── main.ts
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── web
│   │   ├── .vercel
│   │   │   ├── README.txt
│   │   │   └── project.json
│   │   ├── app
│   │   │   ├── (console)
│   │   │   │   ├── access-requests
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── apply
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── atm
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── audit
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── consents
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── credentials
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── data
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── digital-id
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── digital-trust
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── dispute
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── dlt
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── dpi-journey
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── economics
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── infrastructure
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── institutions
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── ledger
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── lifecycle
│   │   │   │   │   ├── layout.tsx
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── liquidity
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── marketplace
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── ml
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── namqr
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── notifications
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── nps
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── nps-roadmap
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── observation
│   │   │   │   │   ├── layout.tsx
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── platform-admin
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── policy
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── regulatory-status
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── risk
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── tokenisation
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── tpp
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── workspaces
│   │   │   │   │   ├── layout.tsx
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── layout.tsx
│   │   │   │   └── page.tsx
│   │   │   ├── error.tsx
│   │   │   ├── globals.css
│   │   │   ├── icon.png
│   │   │   ├── layout.tsx
│   │   │   └── not-found.tsx
│   │   ├── components
│   │   │   ├── layouts
│   │   │   │   ├── PipelineBoard.tsx
│   │   │   │   ├── ResourceCardGrid.tsx
│   │   │   │   ├── SignalRail.tsx
│   │   │   │   └── StatusStrip.tsx
│   │   │   ├── AppShell.tsx
│   │   │   ├── BrandLogo.tsx
│   │   │   ├── FirstRun.tsx
│   │   │   ├── IdentityCardPreview.tsx
│   │   │   └── ui.tsx
│   │   ├── lib
│   │   │   ├── api.tsx
│   │   │   ├── copy.ts
│   │   │   ├── csv.ts
│   │   │   └── platform.ts
│   │   ├── public
│   │   │   └── brand
│   │   │       ├── logo-buffr-sandbox.jpeg
│   │   │       └── logo-buffr-sandbox.png
│   │   ├── .env.local
│   │   ├── .env.local.example
│   │   ├── .gitignore
│   │   ├── next-env.d.ts
│   │   ├── next.config.js
│   │   ├── package.json
│   │   ├── postcss.config.js
│   │   ├── tsconfig.json
│   │   └── tsconfig.tsbuildinfo
│   └── workspace-service
│       ├── src
│       │   └── main.ts
│       ├── Dockerfile
│       ├── package.json
│       └── tsconfig.json
├── brand
│   ├── README.md
│   ├── logo-buffr-sandbox.jpeg
│   ├── logo-buffr-sandbox.png
│   └── tokens.css
├── db
│   └── target
│       ├── grants.sql
│       └── schema.sql
├── docs
│   ├── api
│   │   ├── openapi
│   │   ├── openapi-coverage-baseline.json
│   │   ├── openapi-coverage.md
│   │   ├── public-routes.json
│   │   └── route-inventory.json
│   ├── architecture
│   │   ├── cross-service-reference-policy.md
│   │   ├── current-to-target-table-map.md
│   │   ├── data-classification.md
│   │   ├── database-domains.md
│   │   ├── dependency-direction.md
│   │   ├── migration-plan-current-to-target.md
│   │   ├── package-boundaries.md
│   │   ├── schema-conformance-rules.md
│   │   ├── service-boundaries.md
│   │   ├── shared-packages.md
│   │   ├── status-lifecycle-map.md
│   │   ├── target-database-design.md
│   │   ├── target-project-structure.md
│   │   └── type-definition-domains.md
│   ├── audits
│   │   ├── code-audit-register-phase-0-2026-10-13.md
│   │   ├── dead-code-register.md
│   │   ├── dependency-inventory.md
│   │   ├── duplication-register.md
│   │   ├── naming-audit.md
│   │   ├── phase-2-starting-state-2026-10-14.md
│   │   ├── schema-conformance-phase-2.md
│   │   ├── schema-inventory.json
│   │   ├── schema-inventory.md
│   │   ├── secret-scan.md
│   │   └── service-inventory.md
│   ├── design
│   │   └── component-register.md
│   ├── gaps
│   │   └── gap-register.md
│   ├── institutions
│   │   ├── BANK_WINDHOEK_SERVICE_LANDSCAPE.md
│   │   ├── FNB_NAMIBIA_SERVICE_LANDSCAPE.md
│   │   ├── NAMPOST_SERVICE_LANDSCAPE.md
│   │   ├── NEDBANK_NAMIBIA_SERVICE_LANDSCAPE.md
│   │   ├── README.md
│   │   ├── STANDARDS_CROSSWALK.md
│   │   └── STANDARD_BANK_NAMIBIA_SERVICE_LANDSCAPE.md
│   ├── quality
│   │   └── deadcode-baseline.json
│   ├── security
│   │   └── identity-service-route-classification.md
│   ├── ai-ml-sandbox-reference.md
│   ├── design-system.md
│   ├── innovation-sandbox-extensions.md
│   ├── marketing.md
│   ├── naming-conventions.md
│   ├── owners.md
│   ├── prd.md
│   ├── requirement-check-map.md
│   ├── schema-compliance-audit.md
│   ├── schema-conformance-exceptions.md
│   ├── schema-port-map.md
│   ├── schema.md
│   ├── security-setup.md
│   └── service-boundaries.md
├── infra
│   └── kong
├── packages
│   ├── auth
│   │   ├── src
│   │   │   ├── api-key-policy.test.ts
│   │   │   ├── api-key-policy.ts
│   │   │   ├── boot-guard.test.ts
│   │   │   ├── boot-guard.ts
│   │   │   ├── break-glass-policy.test.ts
│   │   │   ├── break-glass-policy.ts
│   │   │   ├── egress-policy.test.ts
│   │   │   ├── egress-policy.ts
│   │   │   ├── index.test.ts
│   │   │   ├── index.ts
│   │   │   ├── mfa.test.ts
│   │   │   ├── mfa.ts
│   │   │   ├── quota-policy.test.ts
│   │   │   ├── quota-policy.ts
│   │   │   ├── role-gate.test.ts
│   │   │   ├── service-token.test.ts
│   │   │   └── service-token.ts
│   │   └── package.json
│   ├── config
│   │   └── src
│   ├── contracts
│   │   ├── src
│   │   │   └── index.ts
│   │   └── package.json
│   ├── db
│   │   ├── src
│   │   │   ├── migrations
│   │   │   │   ├── 0001_type_definition.sql
│   │   │   │   ├── 0002_organizations.sql
│   │   │   │   ├── 0003_audit_events.sql
│   │   │   │   ├── 0004_regulators_rails_rubric.sql
│   │   │   │   ├── 0005_lifecycle.sql
│   │   │   │   ├── 0006_open_banking.sql
│   │   │   │   ├── 0007_synthetic_core.sql
│   │   │   │   ├── 0009_regulator_directives_committee.sql
│   │   │   │   ├── 0010_marketplace_workspace.sql
│   │   │   │   ├── 0011_phase5_extensions.sql
│   │   │   │   ├── 0012_host_bank_organizations.sql
│   │   │   │   ├── 0015_notifications.sql
│   │   │   │   ├── 0017_bank_product_categories.sql
│   │   │   │   ├── 0018_identity_auth.sql
│   │   │   │   ├── 0019_api_request_traces.sql
│   │   │   │   ├── 0020_ml_scorecards.sql
│   │   │   │   ├── 0021_seed_cran_regulator.sql
│   │   │   │   ├── 0022_regulator_organizations.sql
│   │   │   │   ├── 0023_gfin_share_columns.sql
│   │   │   │   ├── 0024_buffr_reglens.sql
│   │   │   │   ├── 0025_open_banking_pis_cof.sql
│   │   │   │   ├── 0026_confirmation_of_payee.sql
│   │   │   │   ├── 0027_nps_fmi_core.sql
│   │   │   │   ├── 0028_nps_fmi_cycles.sql
│   │   │   │   ├── 0029_nps_fmi_liquidity.sql
│   │   │   │   ├── 0030_nps_fmi_regulatory.sql
│   │   │   │   ├── 0031_sadc_rtgs.sql
│   │   │   │   ├── 0032_payment_quotes.sql
│   │   │   │   ├── 0033_product_ledger.sql
│   │   │   │   ├── 0034_risk_cases.sql
│   │   │   │   ├── 0035_dispute_cases.sql
│   │   │   │   ├── 0036_evidence_packs.sql
│   │   │   │   ├── 0037_policy_evaluations.sql
│   │   │   │   ├── 0038_namqr_trust.sql
│   │   │   │   ├── 0039_card_rail.sql
│   │   │   │   ├── 0040_emoney_trust.sql
│   │   │   │   ├── 0041_channel_playbooks.sql
│   │   │   │   ├── 0042_nps_roadmap_ritual.sql
│   │   │   │   ├── 0043_regulatory_economics.sql
│   │   │   │   ├── 0044_exit_reject_reasons.sql
│   │   │   │   ├── 0045_namqr_and_bank_status_logs.sql
│   │   │   │   ├── 0046_decouple_0007_cross_service_fks.sql
│   │   │   │   ├── 0047_dlt_ml_tokenisation_runtimes.sql
│   │   │   │   ├── 0048_regulator_mou.sql
│   │   │   │   ├── 0049_application_regulator_mou_link.sql
│   │   │   │   ├── 0050_regulatory_status_simulation.sql
│   │   │   │   ├── 0051_csp_accreditation.sql
│   │   │   │   ├── 0052_digital_certificates.sql
│   │   │   │   ├── 0053_electronic_signatures.sql
│   │   │   │   ├── 0054_atm_network.sql
│   │   │   │   ├── 0055_usf_infrastructure.sql
│   │   │   │   ├── 0058_reference_bank_replay_and_fault_scenarios.sql
│   │   │   │   ├── 0059_marketplace_interoperability.sql
│   │   │   │   ├── 0060_ml_feature_manifest.sql
│   │   │   │   ├── 0061_identity_workspace_lifecycle_hardening.sql
│   │   │   │   ├── 0069_digital_id_verification.sql
│   │   │   │   ├── 0070_consent_manager.sql
│   │   │   │   ├── 0071_diginam_demo_seeds.sql
│   │   │   │   ├── 0072_marketplace_listing_billing.sql
│   │   │   │   ├── 0073_evaluation_invites.sql
│   │   │   │   ├── 0074_workspace_compute_and_org_export.sql
│   │   │   │   ├── 0075_pii_attestations.sql
│   │   │   │   ├── 0076_host_institution_type.sql
│   │   │   │   ├── 0077_namfisa_sandbox_process.sql
│   │   │   │   ├── 0078_financial_intelligence.sql
│   │   │   │   ├── 0079_microlending_conduct_policy.sql
│   │   │   │   ├── 0080_regulatory_corpus_and_mou_commitments.sql
│   │   │   │   ├── 0081_api_key_scope_expiry.sql
│   │   │   │   ├── 0082_application_rejection_reasons.sql
│   │   │   │   ├── 0083_workspace_usage_metering.sql
│   │   │   │   ├── 0084_break_glass_access.sql
│   │   │   │   ├── 0085_key_management.sql
│   │   │   │   ├── 0086_workspace_egress.sql
│   │   │   │   ├── 0087_innovator_organization_type.sql
│   │   │   │   ├── 0088_schema_conformance_views.sql
│   │   │   │   ├── 0089_mfa_factors.sql
│   │   │   │   ├── 0090_applicant_transition_targets.sql
│   │   │   │   ├── 0091_conformance_reference_columns_exclude_keys.sql
│   │   │   │   ├── 0092_conformance_classification.sql
│   │   │   │   ├── 0093_niss_queue_no_transitions.sql
│   │   │   │   └── 0094_reglens_finding_lifecycle.sql
│   │   │   ├── schema
│   │   │   ├── conformance.test.ts
│   │   │   ├── decision-gate.ts
│   │   │   ├── env-file.ts
│   │   │   ├── index.ts
│   │   │   ├── migrate.ts
│   │   │   └── pool.ts
│   │   ├── conformance-baseline.json
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── events
│   │   ├── src
│   │   │   └── index.ts
│   │   └── package.json
│   ├── institution-packs
│   │   ├── src
│   │   │   └── index.ts
│   │   └── package.json
│   ├── jurisdiction-packs
│   │   └── namibia
│   │       └── pack.json
│   ├── telemetry
│   │   ├── src
│   │   │   └── index.ts
│   │   └── package.json
│   └── test-support
│       ├── src
│       │   └── index.ts
│       └── package.json
├── scripts
│   ├── docker
│   │   └── sync-service-dockerfiles.sh
│   ├── architecture-inventory.mjs
│   ├── copy-snake-case-guard.sh
│   ├── deadcode-check.mjs
│   ├── diginam-smoke.sh
│   ├── dpi-journey-smoke.sh
│   ├── measure-target-views-on-current.mjs
│   ├── n94-org-spoof-smoke.sh
│   ├── namfisa-suptech-smoke.sh
│   ├── naming-unbundle-audit.sh
│   ├── nampost-boundary-guard.sh
│   ├── never-auto-licence-audit.sh
│   ├── provision-test-db.sh
│   ├── route-auth-sweep.mjs
│   ├── route-inventory.mjs
│   ├── schema-audit.sh
│   ├── schema-inventory.mjs
│   ├── secret-scan.sh
│   ├── security-audit.sh
│   ├── service-auth-smoke.sh
│   ├── smoke.sh
│   └── verify-target-schema.mjs
├── .env
├── .env.example
├── .env.local
├── .gitignore
├── .jscpd.json
├── .npmrc
├── CLAUDE.md
├── Crowdfunding-Guidelines-12Dec-2025.pdf
├── Crowdfunding-Guidelines-12Dec-2025.pdf.txt
├── FINANCIAL-INTELLIGENCE-ACT-13-OF-2012.pdf
├── FINANCIAL-INTELLIGENCE-ACT-13-OF-2012.pdf.txt
├── Financial-Institutions-and-Markets-Act-2021-Act-No.-2-of-2021.pdf
├── Financial-Institutions-and-Markets-Act-2021-Act-No.-2-of-2021.pdf.txt
├── Government-Gazette-Levy-Imposition.pdf
├── Government-Gazette-Levy-Imposition.pdf.txt
├── NAMFISA-Regulatory-Sandbox-Cohort-2-Application-Form.docx
├── NAMFISA-Regulatory-Sandbox-Cohort-2-Application-Form.docx.txt
├── NAMFISA-Regulatory-Sandbox-Guidance-Note-for-Microlending-Cohort.docx
├── NAMFISA-Regulatory-Sandbox-Guidance-Note-for-Microlending-Cohort.docx.txt
├── Namibia-Financial-Institutions-Supervisory-Authority-Act-3-of-2021.pdf
├── Namibia_DPA-Bill.pdf
├── National Root CA KI 14 Sep 2026.pdf
├── National Root CA KI 14 Sep 2026.pdf.txt
├── PKI GOVERNANCE LZ 14 SEP 2026.pdf
├── PKI GOVERNANCE LZ 14 SEP 2026.pdf.txt
├── README.md
├── SECURITY.md
├── Sandbox-Cohort-2_Process_CF_P2P_12Dec-2025.pdf
├── Sandbox-Cohort-2_Process_CF_P2P_12Dec-2025.pdf.txt
├── docker-compose.yml
├── package-lock.json
├── package.json
├── tree.md
└── turbo.json

217 directories, 567 files
```
