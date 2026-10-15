---
status: audit
owner: Platform lead
last_reviewed: 2026-10-15
supersedes:
superseded_by: 
---

# Dead-code register

Command: `node scripts/deadcode-check.mjs` (runs `npx knip --reporter json`).
Run: 2026-10-14T02:35Z at commit 3e218b6 plus working tree. The two reglens-service entries in the earlier baseline went stale (pg is now imported there) and were cleared with --update. Tool: knip 6.40.0 (pinned; 6.41.0 was inside the 7-day cool-down).
Scope: `apps/*` and `packages/*` per `knip.json`. Exclusions: `dist`, `.next`, `node_modules`, test files per knip defaults.
Result 2026-10-15: all 128 findings removed (gap G-010 closed); the baseline is empty and the gate fails on any finding. Rows below are the history of the 2026-10-14 run.
Raw count (2026-10-14): 128 findings in the baseline (`docs/quality/deadcode-baseline.json`): dependencies 43, devDependencies 79, exports 4, types 2, files 0.
Gap: G-010 (removal, one finding family per commit). Owner for every row: Platform lead.
Next action: Phase 6 of the build order removes the "remove now" rows, then runs `node scripts/deadcode-check.mjs --update` so the baseline only shrinks.

## Summary by family

| Family | Count | Action |
|---|---:|---|
| dependencies: pg | 42 | remove now |
| devDependencies: @types/pg | 42 | remove now |
| devDependencies: @types/express | 36 | verify dynamic use |
| dependencies: socket.io-client (web) | 1 | remove now |
| devDependencies: vitest (root) | 1 | keep with reason |
| exports | 4 | remove now |
| types | 2 | remove now |

Not dead: the tracked workspace packages `contracts`, `events`, `institution-packs` and `test-support` have no importer today. They are targets in `docs/ARCHITECTURE.md` (api-contracts, events, data pack, testing) and are kept with that reason, not counted by knip.

## Findings

| Finding | Kind | File | Proposed action | Owner | Gap |
|---|---|---|---|---|---|
| pg | dependencies | apps/ais-service/package.json | remove now: No direct import in this service; @buffrsandbox/db carries pg. Verify with a service build after removal | Platform lead | G-010 |
| @types/express | devDependencies | apps/ais-service/package.json | verify dynamic use: Only 4 services import express types (bank-simulator, financial-intelligence, gateway, sandbox-lifecycle); the other 36 may need it for NestJS platform-express typing. Remove, run tsc, keep what fails | Platform lead | G-010 |
| @types/pg | devDependencies | apps/ais-service/package.json | remove now: Same service has no direct pg import; type is carried by @buffrsandbox/db | Platform lead | G-010 |
| pg | dependencies | apps/atm-service/package.json | remove now: No direct import in this service; @buffrsandbox/db carries pg. Verify with a service build after removal | Platform lead | G-010 |
| @types/express | devDependencies | apps/atm-service/package.json | verify dynamic use: Only 4 services import express types (bank-simulator, financial-intelligence, gateway, sandbox-lifecycle); the other 36 may need it for NestJS platform-express typing. Remove, run tsc, keep what fails | Platform lead | G-010 |
| @types/pg | devDependencies | apps/atm-service/package.json | remove now: Same service has no direct pg import; type is carried by @buffrsandbox/db | Platform lead | G-010 |
| pg | dependencies | apps/audit-service/package.json | remove now: No direct import in this service; @buffrsandbox/db carries pg. Verify with a service build after removal | Platform lead | G-010 |
| @types/express | devDependencies | apps/audit-service/package.json | verify dynamic use: Only 4 services import express types (bank-simulator, financial-intelligence, gateway, sandbox-lifecycle); the other 36 may need it for NestJS platform-express typing. Remove, run tsc, keep what fails | Platform lead | G-010 |
| @types/pg | devDependencies | apps/audit-service/package.json | remove now: Same service has no direct pg import; type is carried by @buffrsandbox/db | Platform lead | G-010 |
| pg | dependencies | apps/bank-simulator-service/package.json | remove now: No direct import in this service; @buffrsandbox/db carries pg. Verify with a service build after removal | Platform lead | G-010 |
| @types/pg | devDependencies | apps/bank-simulator-service/package.json | remove now: Same service has no direct pg import; type is carried by @buffrsandbox/db | Platform lead | G-010 |
| pg | dependencies | apps/card-service/package.json | remove now: No direct import in this service; @buffrsandbox/db carries pg. Verify with a service build after removal | Platform lead | G-010 |
| @types/express | devDependencies | apps/card-service/package.json | verify dynamic use: Only 4 services import express types (bank-simulator, financial-intelligence, gateway, sandbox-lifecycle); the other 36 may need it for NestJS platform-express typing. Remove, run tsc, keep what fails | Platform lead | G-010 |
| @types/pg | devDependencies | apps/card-service/package.json | remove now: Same service has no direct pg import; type is carried by @buffrsandbox/db | Platform lead | G-010 |
| pg | dependencies | apps/certificate-service/package.json | remove now: No direct import in this service; @buffrsandbox/db carries pg. Verify with a service build after removal | Platform lead | G-010 |
| @types/express | devDependencies | apps/certificate-service/package.json | verify dynamic use: Only 4 services import express types (bank-simulator, financial-intelligence, gateway, sandbox-lifecycle); the other 36 may need it for NestJS platform-express typing. Remove, run tsc, keep what fails | Platform lead | G-010 |
| @types/pg | devDependencies | apps/certificate-service/package.json | remove now: Same service has no direct pg import; type is carried by @buffrsandbox/db | Platform lead | G-010 |
| pg | dependencies | apps/channel-service/package.json | remove now: No direct import in this service; @buffrsandbox/db carries pg. Verify with a service build after removal | Platform lead | G-010 |
| @types/express | devDependencies | apps/channel-service/package.json | verify dynamic use: Only 4 services import express types (bank-simulator, financial-intelligence, gateway, sandbox-lifecycle); the other 36 may need it for NestJS platform-express typing. Remove, run tsc, keep what fails | Platform lead | G-010 |
| @types/pg | devDependencies | apps/channel-service/package.json | remove now: Same service has no direct pg import; type is carried by @buffrsandbox/db | Platform lead | G-010 |
| pg | dependencies | apps/cof-service/package.json | remove now: No direct import in this service; @buffrsandbox/db carries pg. Verify with a service build after removal | Platform lead | G-010 |
| @types/express | devDependencies | apps/cof-service/package.json | verify dynamic use: Only 4 services import express types (bank-simulator, financial-intelligence, gateway, sandbox-lifecycle); the other 36 may need it for NestJS platform-express typing. Remove, run tsc, keep what fails | Platform lead | G-010 |
| @types/pg | devDependencies | apps/cof-service/package.json | remove now: Same service has no direct pg import; type is carried by @buffrsandbox/db | Platform lead | G-010 |
| pg | dependencies | apps/consent-service/package.json | remove now: No direct import in this service; @buffrsandbox/db carries pg. Verify with a service build after removal | Platform lead | G-010 |
| @types/express | devDependencies | apps/consent-service/package.json | verify dynamic use: Only 4 services import express types (bank-simulator, financial-intelligence, gateway, sandbox-lifecycle); the other 36 may need it for NestJS platform-express typing. Remove, run tsc, keep what fails | Platform lead | G-010 |
| @types/pg | devDependencies | apps/consent-service/package.json | remove now: Same service has no direct pg import; type is carried by @buffrsandbox/db | Platform lead | G-010 |
| pg | dependencies | apps/cop-service/package.json | remove now: No direct import in this service; @buffrsandbox/db carries pg. Verify with a service build after removal | Platform lead | G-010 |
| @types/express | devDependencies | apps/cop-service/package.json | verify dynamic use: Only 4 services import express types (bank-simulator, financial-intelligence, gateway, sandbox-lifecycle); the other 36 may need it for NestJS platform-express typing. Remove, run tsc, keep what fails | Platform lead | G-010 |
| @types/pg | devDependencies | apps/cop-service/package.json | remove now: Same service has no direct pg import; type is carried by @buffrsandbox/db | Platform lead | G-010 |
| pg | dependencies | apps/digital-id-service/package.json | remove now: No direct import in this service; @buffrsandbox/db carries pg. Verify with a service build after removal | Platform lead | G-010 |
| @types/express | devDependencies | apps/digital-id-service/package.json | verify dynamic use: Only 4 services import express types (bank-simulator, financial-intelligence, gateway, sandbox-lifecycle); the other 36 may need it for NestJS platform-express typing. Remove, run tsc, keep what fails | Platform lead | G-010 |
| @types/pg | devDependencies | apps/digital-id-service/package.json | remove now: Same service has no direct pg import; type is carried by @buffrsandbox/db | Platform lead | G-010 |
| pg | dependencies | apps/dispute-service/package.json | remove now: No direct import in this service; @buffrsandbox/db carries pg. Verify with a service build after removal | Platform lead | G-010 |
| @types/express | devDependencies | apps/dispute-service/package.json | verify dynamic use: Only 4 services import express types (bank-simulator, financial-intelligence, gateway, sandbox-lifecycle); the other 36 may need it for NestJS platform-express typing. Remove, run tsc, keep what fails | Platform lead | G-010 |
| @types/pg | devDependencies | apps/dispute-service/package.json | remove now: Same service has no direct pg import; type is carried by @buffrsandbox/db | Platform lead | G-010 |
| pg | dependencies | apps/distributed-ledger-sandbox-service/package.json | remove now: No direct import in this service; @buffrsandbox/db carries pg. Verify with a service build after removal | Platform lead | G-010 |
| @types/pg | devDependencies | apps/distributed-ledger-sandbox-service/package.json | remove now: Same service has no direct pg import; type is carried by @buffrsandbox/db | Platform lead | G-010 |
| pg | dependencies | apps/economics-service/package.json | remove now: No direct import in this service; @buffrsandbox/db carries pg. Verify with a service build after removal | Platform lead | G-010 |
| @types/express | devDependencies | apps/economics-service/package.json | verify dynamic use: Only 4 services import express types (bank-simulator, financial-intelligence, gateway, sandbox-lifecycle); the other 36 may need it for NestJS platform-express typing. Remove, run tsc, keep what fails | Platform lead | G-010 |
| @types/pg | devDependencies | apps/economics-service/package.json | remove now: Same service has no direct pg import; type is carried by @buffrsandbox/db | Platform lead | G-010 |
| pg | dependencies | apps/egress-proxy-service/package.json | remove now: No direct import in this service; @buffrsandbox/db carries pg. Verify with a service build after removal | Platform lead | G-010 |
| @types/pg | devDependencies | apps/egress-proxy-service/package.json | remove now: Same service has no direct pg import; type is carried by @buffrsandbox/db | Platform lead | G-010 |
| pg | dependencies | apps/emoney-service/package.json | remove now: No direct import in this service; @buffrsandbox/db carries pg. Verify with a service build after removal | Platform lead | G-010 |
| @types/express | devDependencies | apps/emoney-service/package.json | verify dynamic use: Only 4 services import express types (bank-simulator, financial-intelligence, gateway, sandbox-lifecycle); the other 36 may need it for NestJS platform-express typing. Remove, run tsc, keep what fails | Platform lead | G-010 |
| @types/pg | devDependencies | apps/emoney-service/package.json | remove now: Same service has no direct pg import; type is carried by @buffrsandbox/db | Platform lead | G-010 |
| pg | dependencies | apps/esignature-service/package.json | remove now: No direct import in this service; @buffrsandbox/db carries pg. Verify with a service build after removal | Platform lead | G-010 |
| @types/express | devDependencies | apps/esignature-service/package.json | verify dynamic use: Only 4 services import express types (bank-simulator, financial-intelligence, gateway, sandbox-lifecycle); the other 36 may need it for NestJS platform-express typing. Remove, run tsc, keep what fails | Platform lead | G-010 |
| @types/pg | devDependencies | apps/esignature-service/package.json | remove now: Same service has no direct pg import; type is carried by @buffrsandbox/db | Platform lead | G-010 |
| pg | dependencies | apps/financial-intelligence-service/package.json | remove now: No direct import in this service; @buffrsandbox/db carries pg. Verify with a service build after removal | Platform lead | G-010 |
| @types/pg | devDependencies | apps/financial-intelligence-service/package.json | remove now: Same service has no direct pg import; type is carried by @buffrsandbox/db | Platform lead | G-010 |
| pg | dependencies | apps/identity-service/package.json | remove now: No direct import in this service; @buffrsandbox/db carries pg. Verify with a service build after removal | Platform lead | G-010 |
| @types/express | devDependencies | apps/identity-service/package.json | verify dynamic use: Only 4 services import express types (bank-simulator, financial-intelligence, gateway, sandbox-lifecycle); the other 36 may need it for NestJS platform-express typing. Remove, run tsc, keep what fails | Platform lead | G-010 |
| @types/pg | devDependencies | apps/identity-service/package.json | remove now: Same service has no direct pg import; type is carried by @buffrsandbox/db | Platform lead | G-010 |
| pg | dependencies | apps/infrastructure-service/package.json | remove now: No direct import in this service; @buffrsandbox/db carries pg. Verify with a service build after removal | Platform lead | G-010 |
| @types/express | devDependencies | apps/infrastructure-service/package.json | verify dynamic use: Only 4 services import express types (bank-simulator, financial-intelligence, gateway, sandbox-lifecycle); the other 36 may need it for NestJS platform-express typing. Remove, run tsc, keep what fails | Platform lead | G-010 |
| @types/pg | devDependencies | apps/infrastructure-service/package.json | remove now: Same service has no direct pg import; type is carried by @buffrsandbox/db | Platform lead | G-010 |
| pg | dependencies | apps/institution-service/package.json | remove now: No direct import in this service; @buffrsandbox/db carries pg. Verify with a service build after removal | Platform lead | G-010 |
| @types/express | devDependencies | apps/institution-service/package.json | verify dynamic use: Only 4 services import express types (bank-simulator, financial-intelligence, gateway, sandbox-lifecycle); the other 36 may need it for NestJS platform-express typing. Remove, run tsc, keep what fails | Platform lead | G-010 |
| @types/pg | devDependencies | apps/institution-service/package.json | remove now: Same service has no direct pg import; type is carried by @buffrsandbox/db | Platform lead | G-010 |
| pg | dependencies | apps/ips-service/package.json | remove now: No direct import in this service; @buffrsandbox/db carries pg. Verify with a service build after removal | Platform lead | G-010 |
| @types/express | devDependencies | apps/ips-service/package.json | verify dynamic use: Only 4 services import express types (bank-simulator, financial-intelligence, gateway, sandbox-lifecycle); the other 36 may need it for NestJS platform-express typing. Remove, run tsc, keep what fails | Platform lead | G-010 |
| @types/pg | devDependencies | apps/ips-service/package.json | remove now: Same service has no direct pg import; type is carried by @buffrsandbox/db | Platform lead | G-010 |
| pg | dependencies | apps/key-management-service/package.json | remove now: No direct import in this service; @buffrsandbox/db carries pg. Verify with a service build after removal | Platform lead | G-010 |
| @types/express | devDependencies | apps/key-management-service/package.json | verify dynamic use: Only 4 services import express types (bank-simulator, financial-intelligence, gateway, sandbox-lifecycle); the other 36 may need it for NestJS platform-express typing. Remove, run tsc, keep what fails | Platform lead | G-010 |
| @types/pg | devDependencies | apps/key-management-service/package.json | remove now: Same service has no direct pg import; type is carried by @buffrsandbox/db | Platform lead | G-010 |
| pg | dependencies | apps/ledger-service/package.json | remove now: No direct import in this service; @buffrsandbox/db carries pg. Verify with a service build after removal | Platform lead | G-010 |
| @types/express | devDependencies | apps/ledger-service/package.json | verify dynamic use: Only 4 services import express types (bank-simulator, financial-intelligence, gateway, sandbox-lifecycle); the other 36 may need it for NestJS platform-express typing. Remove, run tsc, keep what fails | Platform lead | G-010 |
| @types/pg | devDependencies | apps/ledger-service/package.json | remove now: Same service has no direct pg import; type is carried by @buffrsandbox/db | Platform lead | G-010 |
| ProductLayersSchematic | exports | apps/marketing/components/marketing/visuals.tsx | remove now: Exported but referenced only in its own file; unexport or delete | Platform lead | G-010 |
| SectionVisual | exports | apps/marketing/components/marketing/visuals.tsx | remove now: Exported but referenced only in its own file; unexport or delete | Platform lead | G-010 |
| DATA_URL | exports | apps/marketing/lib/urls.ts | remove now: Exported but referenced only in its own file; unexport or delete | Platform lead | G-010 |
| pg | dependencies | apps/marketplace-service/package.json | remove now: No direct import in this service; @buffrsandbox/db carries pg. Verify with a service build after removal | Platform lead | G-010 |
| @types/express | devDependencies | apps/marketplace-service/package.json | verify dynamic use: Only 4 services import express types (bank-simulator, financial-intelligence, gateway, sandbox-lifecycle); the other 36 may need it for NestJS platform-express typing. Remove, run tsc, keep what fails | Platform lead | G-010 |
| @types/pg | devDependencies | apps/marketplace-service/package.json | remove now: Same service has no direct pg import; type is carried by @buffrsandbox/db | Platform lead | G-010 |
| pg | dependencies | apps/ml-sandbox-service/package.json | remove now: No direct import in this service; @buffrsandbox/db carries pg. Verify with a service build after removal | Platform lead | G-010 |
| @types/pg | devDependencies | apps/ml-sandbox-service/package.json | remove now: Same service has no direct pg import; type is carried by @buffrsandbox/db | Platform lead | G-010 |
| pg | dependencies | apps/namclear-service/package.json | remove now: No direct import in this service; @buffrsandbox/db carries pg. Verify with a service build after removal | Platform lead | G-010 |
| @types/express | devDependencies | apps/namclear-service/package.json | verify dynamic use: Only 4 services import express types (bank-simulator, financial-intelligence, gateway, sandbox-lifecycle); the other 36 may need it for NestJS platform-express typing. Remove, run tsc, keep what fails | Platform lead | G-010 |
| @types/pg | devDependencies | apps/namclear-service/package.json | remove now: Same service has no direct pg import; type is carried by @buffrsandbox/db | Platform lead | G-010 |
| pg | dependencies | apps/qr-service/package.json | remove now: No direct import in this service; @buffrsandbox/db carries pg. Verify with a service build after removal | Platform lead | G-010 |
| @types/pg | devDependencies | apps/qr-service/package.json | remove now: Same service has no direct pg import; type is carried by @buffrsandbox/db | Platform lead | G-010 |
| @types/express | devDependencies | apps/niss-service/package.json | verify dynamic use: Only 4 services import express types (bank-simulator, financial-intelligence, gateway, sandbox-lifecycle); the other 36 may need it for NestJS platform-express typing. Remove, run tsc, keep what fails | Platform lead | G-010 |
| CONFIGS | exports | apps/niss-service/src/liquidity.ts | remove now: Exported but referenced only in its own file; unexport or delete | Platform lead | G-010 |
| PaymentOutcome | types | apps/niss-service/src/liquidity.ts | remove now: Exported type referenced only in its own file; unexport | Platform lead | G-010 |
| pg | dependencies | apps/notification-service/package.json | remove now: No direct import in this service; @buffrsandbox/db carries pg. Verify with a service build after removal | Platform lead | G-010 |
| @types/express | devDependencies | apps/notification-service/package.json | verify dynamic use: Only 4 services import express types (bank-simulator, financial-intelligence, gateway, sandbox-lifecycle); the other 36 may need it for NestJS platform-express typing. Remove, run tsc, keep what fails | Platform lead | G-010 |
| @types/pg | devDependencies | apps/notification-service/package.json | remove now: Same service has no direct pg import; type is carried by @buffrsandbox/db | Platform lead | G-010 |
| pg | dependencies | apps/nps-roadmap-service/package.json | remove now: No direct import in this service; @buffrsandbox/db carries pg. Verify with a service build after removal | Platform lead | G-010 |
| @types/express | devDependencies | apps/nps-roadmap-service/package.json | verify dynamic use: Only 4 services import express types (bank-simulator, financial-intelligence, gateway, sandbox-lifecycle); the other 36 may need it for NestJS platform-express typing. Remove, run tsc, keep what fails | Platform lead | G-010 |
| @types/pg | devDependencies | apps/nps-roadmap-service/package.json | remove now: Same service has no direct pg import; type is carried by @buffrsandbox/db | Platform lead | G-010 |
| @types/express | devDependencies | apps/observation-deck-service/package.json | verify dynamic use: Only 4 services import express types (bank-simulator, financial-intelligence, gateway, sandbox-lifecycle); the other 36 may need it for NestJS platform-express typing. Remove, run tsc, keep what fails | Platform lead | G-010 |
| pg | dependencies | apps/open-banking-service/package.json | remove now: No direct import in this service; @buffrsandbox/db carries pg. Verify with a service build after removal | Platform lead | G-010 |
| @types/express | devDependencies | apps/open-banking-service/package.json | verify dynamic use: Only 4 services import express types (bank-simulator, financial-intelligence, gateway, sandbox-lifecycle); the other 36 may need it for NestJS platform-express typing. Remove, run tsc, keep what fails | Platform lead | G-010 |
| @types/pg | devDependencies | apps/open-banking-service/package.json | remove now: Same service has no direct pg import; type is carried by @buffrsandbox/db | Platform lead | G-010 |
| pg | dependencies | apps/pis-service/package.json | remove now: No direct import in this service; @buffrsandbox/db carries pg. Verify with a service build after removal | Platform lead | G-010 |
| @types/express | devDependencies | apps/pis-service/package.json | verify dynamic use: Only 4 services import express types (bank-simulator, financial-intelligence, gateway, sandbox-lifecycle); the other 36 may need it for NestJS platform-express typing. Remove, run tsc, keep what fails | Platform lead | G-010 |
| @types/pg | devDependencies | apps/pis-service/package.json | remove now: Same service has no direct pg import; type is carried by @buffrsandbox/db | Platform lead | G-010 |
| pg | dependencies | apps/pki-service/package.json | remove now: No direct import in this service; @buffrsandbox/db carries pg. Verify with a service build after removal | Platform lead | G-010 |
| @types/express | devDependencies | apps/pki-service/package.json | verify dynamic use: Only 4 services import express types (bank-simulator, financial-intelligence, gateway, sandbox-lifecycle); the other 36 may need it for NestJS platform-express typing. Remove, run tsc, keep what fails | Platform lead | G-010 |
| @types/pg | devDependencies | apps/pki-service/package.json | remove now: Same service has no direct pg import; type is carried by @buffrsandbox/db | Platform lead | G-010 |
| pg | dependencies | apps/policy-service/package.json | remove now: No direct import in this service; @buffrsandbox/db carries pg. Verify with a service build after removal | Platform lead | G-010 |
| @types/express | devDependencies | apps/policy-service/package.json | verify dynamic use: Only 4 services import express types (bank-simulator, financial-intelligence, gateway, sandbox-lifecycle); the other 36 may need it for NestJS platform-express typing. Remove, run tsc, keep what fails | Platform lead | G-010 |
| @types/pg | devDependencies | apps/policy-service/package.json | remove now: Same service has no direct pg import; type is carried by @buffrsandbox/db | Platform lead | G-010 |
| RuleOutcome | types | apps/policy-service/src/microlending.ts | remove now: Exported type referenced only in its own file; unexport | Platform lead | G-010 |
| pg | dependencies | apps/regulator-workflow-service/package.json | remove now: No direct import in this service; @buffrsandbox/db carries pg. Verify with a service build after removal | Platform lead | G-010 |
| @types/express | devDependencies | apps/regulator-workflow-service/package.json | verify dynamic use: Only 4 services import express types (bank-simulator, financial-intelligence, gateway, sandbox-lifecycle); the other 36 may need it for NestJS platform-express typing. Remove, run tsc, keep what fails | Platform lead | G-010 |
| @types/pg | devDependencies | apps/regulator-workflow-service/package.json | remove now: Same service has no direct pg import; type is carried by @buffrsandbox/db | Platform lead | G-010 |
| pg | dependencies | apps/regulatory-status-service/package.json | remove now: No direct import in this service; @buffrsandbox/db carries pg. Verify with a service build after removal | Platform lead | G-010 |
| @types/express | devDependencies | apps/regulatory-status-service/package.json | verify dynamic use: Only 4 services import express types (bank-simulator, financial-intelligence, gateway, sandbox-lifecycle); the other 36 may need it for NestJS platform-express typing. Remove, run tsc, keep what fails | Platform lead | G-010 |
| @types/pg | devDependencies | apps/regulatory-status-service/package.json | remove now: Same service has no direct pg import; type is carried by @buffrsandbox/db | Platform lead | G-010 |
| pg | dependencies | apps/risk-service/package.json | remove now: No direct import in this service; @buffrsandbox/db carries pg. Verify with a service build after removal | Platform lead | G-010 |
| @types/express | devDependencies | apps/risk-service/package.json | verify dynamic use: Only 4 services import express types (bank-simulator, financial-intelligence, gateway, sandbox-lifecycle); the other 36 may need it for NestJS platform-express typing. Remove, run tsc, keep what fails | Platform lead | G-010 |
| @types/pg | devDependencies | apps/risk-service/package.json | remove now: Same service has no direct pg import; type is carried by @buffrsandbox/db | Platform lead | G-010 |
| pg | dependencies | apps/sadc-rtgs-service/package.json | remove now: No direct import in this service; @buffrsandbox/db carries pg. Verify with a service build after removal | Platform lead | G-010 |
| @types/express | devDependencies | apps/sadc-rtgs-service/package.json | verify dynamic use: Only 4 services import express types (bank-simulator, financial-intelligence, gateway, sandbox-lifecycle); the other 36 may need it for NestJS platform-express typing. Remove, run tsc, keep what fails | Platform lead | G-010 |
| @types/pg | devDependencies | apps/sadc-rtgs-service/package.json | remove now: Same service has no direct pg import; type is carried by @buffrsandbox/db | Platform lead | G-010 |
| pg | dependencies | apps/sandbox-lifecycle-service/package.json | remove now: No direct import in this service; @buffrsandbox/db carries pg. Verify with a service build after removal | Platform lead | G-010 |
| @types/pg | devDependencies | apps/sandbox-lifecycle-service/package.json | remove now: Same service has no direct pg import; type is carried by @buffrsandbox/db | Platform lead | G-010 |
| pg | dependencies | apps/synthetic-data-service/package.json | remove now: No direct import in this service; @buffrsandbox/db carries pg. Verify with a service build after removal | Platform lead | G-010 |
| @types/express | devDependencies | apps/synthetic-data-service/package.json | verify dynamic use: Only 4 services import express types (bank-simulator, financial-intelligence, gateway, sandbox-lifecycle); the other 36 may need it for NestJS platform-express typing. Remove, run tsc, keep what fails | Platform lead | G-010 |
| @types/pg | devDependencies | apps/synthetic-data-service/package.json | remove now: Same service has no direct pg import; type is carried by @buffrsandbox/db | Platform lead | G-010 |
| pg | dependencies | apps/tokenisation-sandbox-service/package.json | remove now: No direct import in this service; @buffrsandbox/db carries pg. Verify with a service build after removal | Platform lead | G-010 |
| @types/pg | devDependencies | apps/tokenisation-sandbox-service/package.json | remove now: Same service has no direct pg import; type is carried by @buffrsandbox/db | Platform lead | G-010 |
| socket.io-client | dependencies | apps/web/package.json | remove now: No import in apps/web (grep, 2026-10-14) | Platform lead | G-010 |
| pg | dependencies | apps/workspace-service/package.json | remove now: No direct import in this service; @buffrsandbox/db carries pg. Verify with a service build after removal | Platform lead | G-010 |
| @types/express | devDependencies | apps/workspace-service/package.json | verify dynamic use: Only 4 services import express types (bank-simulator, financial-intelligence, gateway, sandbox-lifecycle); the other 36 may need it for NestJS platform-express typing. Remove, run tsc, keep what fails | Platform lead | G-010 |
| @types/pg | devDependencies | apps/workspace-service/package.json | remove now: Same service has no direct pg import; type is carried by @buffrsandbox/db | Platform lead | G-010 |
| vitest | devDependencies | package.json | keep with reason: Root test runner used by workspaces through turbo; knip does not see script use. Recheck after the root test script is added | Platform lead | G-010 |
