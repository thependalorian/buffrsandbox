---
status: audit
owner: Platform lead
last_reviewed: 2026-10-14
supersedes:
superseded_by: 
---

# Code Audit Register — Phase 0 (read and inventory, no changes)

Generated 2026-10-13 by agent run. Spec: `Buffr Sandbox: Unified National Digital Sandbox for
Namibia` + implementation prompt (Full Build, Zero Debt), Phase 0.

**Method.** Static analysis only: decorator scan of every `apps/*/src/*.ts`, SQL parse of all
migrations, `git log -p` history scan, `knip` (dead code), `jscpd` (duplication, 15-line/50-token,
strict mode, gitignore-respecting), existing repo guards (`npm run ci:static`, exit 0).
No service was started; no database probe was run in this phase (Phase 0 = no changes, no deploys).

**Raw data:** route/service JSON and schema JSON produced alongside this run (ephemeral);
all findings below are reproducible with the commands named in each section.

---

## 1. Service inventory

- Package manifests scanned: 55 `package.json` files (48 under `apps/`, 7 workspace root/package manifests).
- Apps exposing HTTP routes: 45 of 48 (Nest controllers, except `egress-proxy-service`, a raw `http` egress filter with no decorators). Zero-route apps: `web`, `marketing` (Next.js), `egress-proxy-service`. `gateway` is a Nest reverse proxy with 2 entry routes.
- Total HTTP routes found by decorator scan: **392**.
- Total tables parsed from migrations: **212** across 73 migration files. Indexes parsed: 170.

| Service | Routes | Service-level auth | Tables referenced | Upstream env vars | TS lines |
|---|---:|---|---:|---|---:|
| ais-service | 4 | tenant-mw + token introspect | 1 | 2 | 143 |
| atm-service | 6 | createTenantMiddleware | 4 | 1 | 246 |
| audit-service | 3 | createTenantMiddleware | 2 | - | 151 |
| bank-simulator-service | 13 | createTenantMiddleware | 10 | 1 | 913 |
| buffr-reglens-service | 8 | NONE | 7 | - | 275 |
| card-service | 6 | createTenantMiddleware | 2 | 2 | 399 |
| certificate-service | 9 | createTenantMiddleware | 3 | 1 | 279 |
| channel-service | 7 | createTenantMiddleware | 3 | 2 | 327 |
| cof-service | 2 | tenant-mw + token introspect | 2 | 3 | 119 |
| consent-manager-service | 9 | createTenantMiddleware | 4 | 3 | 346 |
| cop-service | 2 | tenant-mw + token introspect | 1 | 3 | 156 |
| digital-id-service | 6 | createTenantMiddleware | 3 | 1 | 220 |
| dispute-service | 6 | createTenantMiddleware | 4 | - | 185 |
| distributed-ledger-sandbox-service | 7 | createTenantMiddleware | 3 | - | 204 |
| economics-service | 12 | createTenantMiddleware | 8 | - | 591 |
| egress-proxy-service | 0 | none detected | 2 | - | 85 |
| emoney-service | 7 | createTenantMiddleware | 6 | 2 | 441 |
| esignature-service | 7 | createTenantMiddleware | 3 | 1 | 249 |
| financial-intelligence-service | 10 | createTenantMiddleware | 8 | 1 | 464 |
| gateway | 2 | session-verify | 1 | 44 | 262 |
| identity-service | 20 | session-verify + api-key | 14 | - | 556 |
| infrastructure-service | 7 | createTenantMiddleware | 4 | - | 185 |
| institution-service | 4 | NONE | 2 | - | 65 |
| ips-service | 5 | createTenantMiddleware | 3 | 3 | 249 |
| key-management-service | 7 | createTenantMiddleware | 5 | - | 300 |
| ledger-service | 6 | createTenantMiddleware | 10 | - | 257 |
| marketing | 0 | none detected | 0 | - | 2080 |
| marketplace-service | 22 | createTenantMiddleware | 15 | 2 | 681 |
| ml-sandbox-service | 9 | createTenantMiddleware | 5 | - | 381 |
| namclear-service | 9 | createTenantMiddleware | 9 | 1 | 439 |
| namibia-qr-service | 9 | createTenantMiddleware | 5 | 1 | 507 |
| niss-service | 13 | createTenantMiddleware | 9 | 2 | 786 |
| notification-service | 4 | NONE | 3 | - | 85 |
| nps-roadmap-service | 8 | createTenantMiddleware | 4 | - | 282 |
| observation-deck-service | 7 | NONE | 1 | 16 | 248 |
| open-banking-service | 8 | createTenantMiddleware + token-introspect | 8 | 5 | 568 |
| pis-service | 6 | tenant-mw + token introspect | 4 | 13 | 926 |
| pki-service | 11 | createTenantMiddleware | 2 | 1 | 335 |
| policy-service | 5 | createTenantMiddleware | 3 | - | 451 |
| regulator-workflow-service | 29 | createTenantMiddleware | 17 | - | 604 |
| regulatory-status-service | 5 | createTenantMiddleware | 3 | 1 | 244 |
| risk-service | 7 | createTenantMiddleware | 5 | 1 | 275 |
| sadc-rtgs-service | 4 | createTenantMiddleware | 3 | - | 157 |
| sandbox-lifecycle-service | 38 | createTenantMiddleware | 26 | 1 | 1400 |
| synthetic-data-service | 5 | createTenantMiddleware | 6 | 1 | 606 |
| tokenisation-sandbox-service | 7 | createTenantMiddleware | 3 | - | 175 |
| web | 0 | n/a (browser app) | 1 | - | 3681 |
| workspace-service | 11 | createTenantMiddleware | 7 | 2 | 544 |

Notes:
- `tenant-mw` = `createTenantMiddleware` from `packages/auth` (401 without a resolvable tenant; `/health` open; header-trust mode can satisfy tenant resolution when `SANDBOX_ALLOW_HEADER_TRUST != "false"`, which is the default).
- Gateway enforces a verified bearer session for every prefix **only when** `SANDBOX_ALLOW_HEADER_TRUST=false`; default configuration accepts unauthenticated requests with a client-supplied `x-org-id` (demo mode).
- `docker-compose.yml` publishes most service ports directly to the host (3001, 3002, 3003, ...), so services are reachable without the gateway.

---

## 2. Route inventory with auth/authorisation status

Auth layers, in order: (1) gateway session check (default: header-trust allowed),
(2) service tenant middleware (health open), (3) in-route checks (token introspection,
scope checks, `requirePlatformAdmin`, restricted-access gates).

**Services with no service-level auth on any route:** `buffr-reglens-service` (incl. `POST /corpus/runs` and `POST /corpus/findings/:id/hitl`), `institution-service` (read-only), `notification-service` (incl. `POST /send`), `observation-deck-service` (read-only deck views). All bind `0.0.0.0` and are port-published in compose.

### ais-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:47 | open (health probe, deliberate) |
| GET | //accounts | src/main.ts:52 | tenant middleware + in-route token introspect |
| GET | //accounts/:accountId/balances | src/main.ts:82 | tenant middleware + in-route token introspect |
| GET | //accounts/:accountId/transactions | src/main.ts:106 | tenant middleware + in-route token introspect |

### atm-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:53 | open (health probe, deliberate) |
| GET | //terminals | src/main.ts:58 | tenant middleware |
| POST | //terminals | src/main.ts:83 | tenant middleware |
| POST | //terminals/:id/status | src/main.ts:120 | tenant middleware |
| POST | //transactions | src/main.ts:140 | tenant middleware |
| GET | //transactions/:id | src/main.ts:221 | tenant middleware |

### audit-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:9 | open (health probe, deliberate) |
| POST | //events | src/main.ts:14 | tenant middleware |
| GET | //events | src/main.ts:88 | tenant middleware |

### bank-simulator-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:90 | open (health probe, deliberate) |
| GET | //stats | src/main.ts:96 | tenant middleware |
| GET | //transactions | src/main.ts:115 | tenant middleware |
| GET | //telemetry | src/main.ts:142 | tenant middleware |
| POST | //:institution/accounts | src/main.ts:157 | tenant middleware |
| GET | //:institution/products | src/main.ts:204 | tenant middleware |
| POST | //:institution/accounts/:accountId/transactions | src/main.ts:218 | tenant middleware |
| GET | //:institution/accounts | src/main.ts:271 | tenant middleware |
| GET | //:institution/accounts/:accountId | src/main.ts:291 | tenant middleware |
| GET | //:institution/accounts/:accountId/transactions | src/main.ts:335 | tenant middleware |
| GET | //:institution/accounts/:accountId/balances | src/main.ts:389 | tenant middleware |
| POST | //:institution/payee-check | src/main.ts:440 | tenant middleware |
| POST | //:institution/payments | src/main.ts:500 | tenant middleware |

### buffr-reglens-service (controller prefix `corpus`)

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | /corpus/health | src/main.ts:18 | open (health probe, deliberate) |
| GET | /corpus/port-map | src/main.ts:28 | **no service-level auth** |
| POST | /corpus/runs | src/main.ts:52 | **no service-level auth** |
| GET | /corpus/runs | src/main.ts:117 | **no service-level auth** |
| GET | /corpus/runs/:id | src/main.ts:132 | **no service-level auth** |
| POST | /corpus/findings/:id/hitl | src/main.ts:156 | **no service-level auth** |
| GET | /corpus/instruments | src/main.ts:227 | **no service-level auth** |
| GET | /corpus/provisions | src/main.ts:240 | **no service-level auth** |

### card-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:48 | open (health probe, deliberate) |
| POST | //authorizations | src/main.ts:60 | tenant middleware |
| POST | //authorizations/:id/approve | src/main.ts:300 | tenant middleware |
| POST | //authorizations/:id/capture | src/main.ts:334 | tenant middleware |
| POST | //authorizations/:id/reverse | src/main.ts:354 | tenant middleware |
| GET | //authorizations/:id | src/main.ts:375 | tenant middleware |

### certificate-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:36 | open (health probe, deliberate) |
| POST | //certificates | src/main.ts:41 | tenant middleware |
| GET | //certificates | src/main.ts:110 | tenant middleware |
| GET | //certificates/:serial | src/main.ts:124 | tenant middleware |
| GET | //certificates/:serial/evidence-check | src/main.ts:147 | tenant middleware |
| POST | //certificates/:serial/suspend | src/main.ts:187 | tenant middleware |
| POST | //certificates/:serial/unsuspend | src/main.ts:192 | tenant middleware |
| POST | //certificates/:serial/expire | src/main.ts:197 | tenant middleware |
| POST | //certificates/:serial/revoke | src/main.ts:217 | tenant middleware |

### channel-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:49 | open (health probe, deliberate) |
| POST | //sessions | src/main.ts:61 | tenant middleware |
| POST | //sessions/:id/steps | src/main.ts:163 | tenant middleware |
| POST | //sessions/:id/complete | src/main.ts:229 | tenant middleware |
| POST | //sessions/:id/abandon | src/main.ts:268 | tenant middleware |
| GET | //sessions/by-reference/:code | src/main.ts:285 | tenant middleware |
| GET | //sessions/:id | src/main.ts:297 | tenant middleware |

### cof-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:46 | open (health probe, deliberate) |
| POST | //confirmations | src/main.ts:51 | tenant middleware + in-route token introspect |

### consent-manager-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:69 | open (health probe, deliberate) |
| POST | //consents | src/main.ts:74 | tenant middleware |
| GET | //consents | src/main.ts:103 | tenant middleware |
| GET | //consents/:id | src/main.ts:117 | tenant middleware |
| POST | //consents/:id/grant | src/main.ts:128 | tenant middleware |
| POST | //consents/:id/deny | src/main.ts:195 | tenant middleware |
| POST | //consents/:id/revoke | src/main.ts:222 | tenant middleware |
| POST | //consents/:id/share | src/main.ts:250 | tenant middleware |
| GET | //consents/:id/shares | src/main.ts:321 | tenant middleware |

### cop-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:47 | open (health probe, deliberate) |
| POST | //verifications | src/main.ts:52 | tenant middleware + in-route token introspect |

### digital-id-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:69 | open (health probe, deliberate) |
| POST | //verifications | src/main.ts:74 | tenant middleware |
| GET | //verifications | src/main.ts:127 | tenant middleware |
| GET | //verifications/:id | src/main.ts:141 | tenant middleware |
| GET | //verifications/:id/check | src/main.ts:155 | tenant middleware |
| POST | //verifications/:id/revoke | src/main.ts:182 | tenant middleware |

### dispute-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:28 | open (health probe, deliberate) |
| POST | //cases | src/main.ts:33 | tenant middleware |
| GET | //cases | src/main.ts:80 | tenant middleware |
| GET | //cases/:id | src/main.ts:99 | tenant middleware |
| POST | //cases/:id/evidence | src/main.ts:115 | tenant middleware |
| POST | //cases/:id/transition | src/main.ts:138 | tenant middleware |

### distributed-ledger-sandbox-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:39 | open (health probe, deliberate) |
| POST | //sessions | src/main.ts:50 | tenant middleware |
| GET | //sessions | src/main.ts:89 | tenant middleware |
| GET | //sessions/:id | src/main.ts:102 | tenant middleware |
| GET | //sessions/:id/chain | src/main.ts:116 | tenant middleware |
| POST | //sessions/:id/blocks | src/main.ts:134 | tenant middleware |
| POST | //sessions/:id/transition | src/main.ts:170 | tenant middleware |

### economics-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:136 | open (health probe, deliberate) |
| GET | //standards | src/main.ts:148 | tenant middleware |
| POST | //observations | src/main.ts:171 | tenant middleware |
| POST | //fee-checks | src/main.ts:263 | tenant middleware |
| GET | //observations | src/main.ts:308 | tenant middleware |
| GET | //alerts | src/main.ts:326 | tenant middleware |
| POST | //conformance-runs | src/main.ts:343 | tenant middleware |
| GET | //conformance-runs | src/main.ts:393 | tenant middleware |
| POST | //capital-snapshots | src/main.ts:410 | tenant middleware |
| GET | //licence-obligations | src/main.ts:466 | tenant middleware |
| POST | //licence-obligations/:id/alert-if-due | src/main.ts:487 | tenant middleware |
| POST | //wallet-limit-checks | src/main.ts:522 | tenant middleware |

### emoney-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:59 | open (health probe, deliberate) |
| GET | //trust-accounts | src/main.ts:71 | tenant middleware |
| POST | //wallets | src/main.ts:83 | tenant middleware |
| GET | //wallets/:id | src/main.ts:135 | tenant middleware |
| POST | //wallets/:id/movements | src/main.ts:148 | tenant middleware |
| POST | //float-reconciliations | src/main.ts:350 | tenant middleware |
| GET | //float-reconciliations/:id | src/main.ts:417 | tenant middleware |

### esignature-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:40 | open (health probe, deliberate) |
| POST | //signatures | src/main.ts:45 | tenant middleware |
| GET | //signatures | src/main.ts:113 | tenant middleware |
| GET | //signatures/:id | src/main.ts:126 | tenant middleware |
| GET | //signatures/:id/evidence-check | src/main.ts:144 | tenant middleware |
| POST | //signatures/:id/verify | src/main.ts:184 | tenant middleware |
| GET | //signatures/:id/verifications | src/main.ts:225 | tenant middleware |

### financial-intelligence-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:58 | open (health probe, deliberate) |
| GET | //sanctions/list | src/main.ts:63 | tenant middleware |
| POST | //screenings | src/main.ts:74 | tenant middleware |
| GET | //screenings | src/main.ts:120 | tenant middleware |
| POST | //screenings/:id/resolve | src/main.ts:134 | tenant middleware |
| POST | //str-reports | src/main.ts:165 | tenant middleware |
| GET | //str-reports | src/main.ts:267 | tenant middleware |
| GET | //str-reports/:id | src/main.ts:280 | tenant middleware |
| POST | //str-reports/:id/transition | src/main.ts:303 | tenant middleware |
| GET | //str-reports/:id/export | src/main.ts:363 | tenant middleware |

### gateway

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:216 | open (health probe, deliberate) |
| GET | / | src/main.ts:221 | session verify / api-key |

### identity-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:91 | open (health probe, deliberate) |
| GET | //orgs | src/main.ts:96 | session verify / api-key |
| GET | //orgs/:id | src/main.ts:106 | session verify / api-key |
| POST | //orgs | src/main.ts:122 | session verify / api-key |
| GET | //me | src/main.ts:146 | session verify / api-key |
| POST | //break-glass | src/main.ts:166 | session verify / api-key |
| GET | //break-glass | src/main.ts:187 | session verify / api-key |
| POST | //break-glass/:id/:decision | src/main.ts:198 | session verify / api-key |
| GET | //break-glass-check | src/main.ts:239 | session verify / api-key |
| GET | //orgs/:id/export | src/main.ts:248 | session verify / api-key |
| POST | //mfa/challenge | src/main.ts:307 | session verify / api-key |
| POST | //users | src/main.ts:313 | session verify / api-key |
| POST | //sessions | src/main.ts:329 | session verify / api-key |
| GET | //sessions/verify | src/main.ts:351 | session verify / api-key |
| POST | //api-keys | src/main.ts:386 | session verify / api-key |
| POST | //api-keys/:id/rotate | src/main.ts:434 | session verify / api-key |
| GET | //api-keys | src/main.ts:471 | session verify / api-key |
| POST | //api-keys/:id/revoke | src/main.ts:482 | session verify / api-key |
| GET | //api-keys/verify | src/main.ts:503 | session verify / api-key |
| POST | //sessions/revoke | src/main.ts:533 | session verify / api-key |

### infrastructure-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:35 | open (health probe, deliberate) |
| GET | //towers | src/main.ts:40 | tenant middleware |
| POST | //towers | src/main.ts:65 | tenant middleware |
| POST | //towers/:id/status | src/main.ts:102 | tenant middleware |
| GET | //subsidies | src/main.ts:125 | tenant middleware |
| POST | //subsidies | src/main.ts:136 | tenant middleware |
| GET | //coverage-gaps | src/main.ts:161 | tenant middleware |

### institution-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:8 | open (health probe, deliberate) |
| GET | / | src/main.ts:13 | **no service-level auth** |
| GET | //rails | src/main.ts:26 | **no service-level auth** |
| GET | //:code | src/main.ts:39 | **no service-level auth** |

### ips-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:36 | open (health probe, deliberate) |
| POST | //payments | src/main.ts:47 | tenant middleware |
| GET | //payments/:id | src/main.ts:183 | tenant middleware |
| POST | //payments/:id/confirm | src/main.ts:196 | tenant middleware |
| GET | //compliance/summary | src/main.ts:221 | tenant middleware |

### key-management-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:58 | open (health probe, deliberate) |
| POST | //keys | src/main.ts:69 | tenant middleware |
| POST | //keys/:purpose/rotate | src/main.ts:85 | tenant middleware |
| GET | //keys | src/main.ts:110 | tenant middleware |
| GET | //keys-due | src/main.ts:121 | tenant middleware |
| POST | //encrypt | src/main.ts:134 | tenant middleware |
| POST | //decrypt | src/main.ts:154 | tenant middleware |

### ledger-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:19 | open (health probe, deliberate) |
| GET | //accounts | src/main.ts:24 | tenant middleware |
| POST | //journals | src/main.ts:37 | tenant middleware |
| GET | //journals/:id | src/main.ts:159 | tenant middleware |
| POST | //reconciliation/runs | src/main.ts:176 | tenant middleware |
| POST | //reconciliation/breaks | src/main.ts:202 | tenant middleware |

### marketplace-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //telemetry | src/main.ts:63 | tenant middleware |
| GET | //health | src/main.ts:87 | open (health probe, deliberate) |
| GET | //listings | src/main.ts:92 | tenant middleware |
| POST | //listings | src/main.ts:110 | tenant middleware |
| POST | //listings/:id/transition | src/main.ts:131 | tenant middleware |
| POST | //listings/:id/invoice | src/main.ts:172 | tenant middleware |
| GET | //listings/:id/invoices | src/main.ts:210 | tenant middleware |
| POST | //invoices/:id/mark-paid | src/main.ts:224 | tenant middleware |
| POST | //listings/:id/evaluation-invites | src/main.ts:259 | tenant middleware |
| GET | //evaluation-invites | src/main.ts:286 | tenant middleware |
| POST | //evaluation-invites/:id/accept | src/main.ts:312 | tenant middleware |
| POST | //evaluation-invites/:id/decline | src/main.ts:354 | tenant middleware |
| POST | //evaluation-invites/:id/cancel | src/main.ts:384 | tenant middleware |
| POST | //listings/:id/test-in-sandbox | src/main.ts:426 | tenant middleware |
| POST | //listings/:id/openapi/validate | src/main.ts:449 | tenant middleware |
| GET | //listings/:id/openapi/validations | src/main.ts:486 | tenant middleware |
| POST | //listings/:id/conformance-tests | src/main.ts:502 | tenant middleware |
| GET | //listings/:id/conformance-tests | src/main.ts:567 | tenant middleware |
| GET | //scorecards | src/main.ts:584 | tenant middleware |
| POST | //scorecards | src/main.ts:602 | tenant middleware |
| GET | //challenges | src/main.ts:638 | tenant middleware |
| POST | //challenges | src/main.ts:650 | tenant middleware |

### ml-sandbox-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:148 | open (health probe, deliberate) |
| POST | //sessions | src/main.ts:159 | tenant middleware |
| GET | //sessions | src/main.ts:197 | tenant middleware |
| GET | //sessions/:id | src/main.ts:210 | tenant middleware |
| POST | //sessions/:id/notebooks/run | src/main.ts:224 | tenant middleware |
| GET | //sessions/:id/runs | src/main.ts:285 | tenant middleware |
| POST | //sessions/:id/transition | src/main.ts:298 | tenant middleware |
| POST | //sessions/:id/scorecard | src/main.ts:319 | tenant middleware |
| GET | //sessions/:id/scorecards | src/main.ts:357 | tenant middleware |

### namclear-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:49 | open (health probe, deliberate) |
| GET | //participants | src/main.ts:54 | tenant middleware |
| POST | //instructions | src/main.ts:66 | tenant middleware |
| POST | //batches/run | src/main.ts:139 | tenant middleware |
| GET | //batches/:id | src/main.ts:322 | tenant middleware |
| GET | //net-positions | src/main.ts:339 | tenant middleware |
| GET | //cycles/current | src/main.ts:353 | tenant middleware |
| GET | //cycles | src/main.ts:369 | tenant middleware |
| POST | //cycles/:id/close | src/main.ts:388 | tenant middleware |

### namibia-qr-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:94 | open (health probe, deliberate) |
| GET | //keys/sandbox-public | src/main.ts:106 | tenant middleware |
| POST | //payloads | src/main.ts:112 | tenant middleware |
| GET | //payloads/:id | src/main.ts:168 | tenant middleware |
| POST | //trust-checks | src/main.ts:182 | tenant middleware |
| GET | //trust-checks/:id | src/main.ts:297 | tenant middleware |
| POST | //transactions | src/main.ts:314 | tenant middleware |
| GET | //transactions | src/main.ts:465 | tenant middleware |
| GET | //transactions/:id | src/main.ts:482 | tenant middleware |

### niss-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //liquidity/scenario | src/main.ts:201 | tenant middleware |
| POST | //liquidity/simulate | src/main.ts:207 | tenant middleware |
| GET | //health | src/main.ts:224 | open (health probe, deliberate) |
| GET | //accounts | src/main.ts:229 | tenant middleware |
| GET | //participants | src/main.ts:241 | tenant middleware |
| POST | //settlements/from-clearing | src/main.ts:252 | tenant middleware |
| POST | //settlements/rtgs | src/main.ts:303 | tenant middleware |
| GET | //settlements/:id | src/main.ts:385 | tenant middleware |
| GET | //queue | src/main.ts:403 | tenant middleware |
| POST | //liquidity/draw | src/main.ts:419 | tenant middleware |
| GET | //mrr | src/main.ts:482 | tenant middleware |
| GET | //collateral | src/main.ts:503 | tenant middleware |
| GET | //compliance/summary | src/main.ts:517 | tenant middleware |

### notification-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:9 | open (health probe, deliberate) |
| GET | //templates | src/main.ts:14 | **no service-level auth** |
| POST | //send | src/main.ts:23 | **no service-level auth** |
| GET | //notifications | src/main.ts:62 | **no service-level auth** |

### nps-roadmap-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:28 | open (health probe, deliberate) |
| GET | //themes | src/main.ts:41 | tenant middleware |
| POST | //reviews | src/main.ts:46 | tenant middleware |
| POST | //reviews/:id/commitments | src/main.ts:126 | tenant middleware |
| GET | //reviews | src/main.ts:176 | tenant middleware |
| GET | //reviews/:id | src/main.ts:188 | tenant middleware |
| POST | //reviews/:id/ready | src/main.ts:212 | tenant middleware |
| POST | //reviews/:id/hitl-approve | src/main.ts:240 | tenant middleware |

### observation-deck-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:51 | open (health probe, deliberate) |
| GET | //deck | src/main.ts:56 | **no service-level auth** |
| GET | //applications | src/main.ts:77 | **no service-level auth** |
| GET | //deck/telemetry | src/main.ts:100 | **no service-level auth** |
| GET | //deck/nps | src/main.ts:116 | **no service-level auth** |
| GET | //deck/leaderboard | src/main.ts:158 | **no service-level auth** |
| GET | //applications/:id/breach-status | src/main.ts:197 | **no service-level auth** |

### open-banking-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:126 | open (health probe, deliberate) |
| GET | //telemetry | src/main.ts:138 | tenant middleware |
| GET | //introspect | src/main.ts:152 | tenant middleware |
| POST | //register | src/main.ts:191 | tenant middleware |
| POST | //par | src/main.ts:258 | tenant middleware |
| GET | //authorize | src/main.ts:302 | tenant middleware |
| POST | //consents/:id/authorize | src/main.ts:365 | tenant middleware |
| POST | //token | src/main.ts:499 | tenant middleware |

### pis-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:299 | open (health probe, deliberate) |
| POST | //quotes | src/main.ts:304 | tenant middleware + in-route token introspect |
| GET | //quotes/:id | src/main.ts:444 | tenant middleware + in-route token introspect |
| GET | //beneficiaries | src/main.ts:477 | tenant middleware + in-route token introspect |
| POST | //payments | src/main.ts:512 | tenant middleware + in-route token introspect |
| GET | //payments/:id | src/main.ts:878 | tenant middleware + in-route token introspect |

### pki-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:55 | open (health probe, deliberate) |
| POST | //accreditations | src/main.ts:60 | tenant middleware |
| GET | //accreditations | src/main.ts:102 | tenant middleware |
| GET | //accreditations/:id | src/main.ts:115 | tenant middleware |
| GET | //accreditations/:id/certificate | src/main.ts:129 | tenant middleware |
| POST | //accreditations/:id/accredit | src/main.ts:154 | tenant middleware |
| POST | //accreditations/:id/suspend | src/main.ts:183 | tenant middleware |
| POST | //accreditations/:id/revoke | src/main.ts:211 | tenant middleware |
| POST | //accreditations/:id/unsuspend | src/main.ts:247 | tenant middleware |
| POST | //accreditations/expire-due | src/main.ts:279 | tenant middleware |
| POST | //accreditations/:id/expire | src/main.ts:302 | tenant middleware |

### policy-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:20 | open (health probe, deliberate) |
| GET | //definitions | src/main.ts:25 | tenant middleware |
| POST | //evaluations | src/main.ts:37 | tenant middleware |
| POST | //microlending/product-checks | src/main.ts:112 | tenant middleware |
| GET | //evaluations/:id | src/main.ts:155 | tenant middleware |

### regulator-workflow-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:10 | open (health probe, deliberate) |
| GET | / | src/main.ts:15 | tenant middleware |
| GET | //mous | src/main.ts:28 | tenant middleware |
| GET | //mous/:id | src/main.ts:41 | tenant middleware |
| GET | //mous/:id/implementation | src/main.ts:57 | tenant middleware |
| POST | //mou-commitments/:commitmentId/status | src/main.ts:90 | tenant middleware |
| GET | //directives | src/main.ts:127 | tenant middleware |
| POST | //directives | src/main.ts:148 | tenant middleware |
| POST | //directives/:id/acknowledge | src/main.ts:169 | tenant middleware |
| POST | //directives/:id/close | src/main.ts:174 | tenant middleware |
| GET | //meetings | src/main.ts:198 | tenant middleware |
| POST | //meetings | src/main.ts:211 | tenant middleware |
| POST | //meetings/:id/cancel | src/main.ts:229 | tenant middleware |
| GET | //fmi/authorisations | src/main.ts:252 | tenant middleware |
| POST | //fmi/authorisations | src/main.ts:269 | tenant middleware |
| POST | //fmi/authorisations/:id/submit | src/main.ts:294 | tenant middleware |
| POST | //fmi/authorisations/:id/review | src/main.ts:299 | tenant middleware |
| POST | //fmi/authorisations/:id/sandbox-approve | src/main.ts:304 | tenant middleware |
| GET | //fmi/designations | src/main.ts:333 | tenant middleware |
| GET | //fmi/penalties | src/main.ts:350 | tenant middleware |
| POST | //fmi/penalties | src/main.ts:367 | tenant middleware |
| POST | //fmi/eft-attestations | src/main.ts:402 | tenant middleware |
| POST | //fmi/stp-attestations | src/main.ts:418 | tenant middleware |
| GET | //fmi/pfmi-assessments | src/main.ts:439 | tenant middleware |
| POST | //fmi/pfmi-assessments | src/main.ts:455 | tenant middleware |
| GET | //fmi/compliance-summary | src/main.ts:471 | tenant middleware |
| GET | //gfin/shares | src/main.ts:529 | tenant middleware |
| POST | //gfin/shares | src/main.ts:541 | tenant middleware |
| POST | //gfin/shares/:id/share | src/main.ts:573 | tenant middleware |

### regulatory-status-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:50 | open (health probe, deliberate) |
| GET | //checks/:tpp_ref | src/main.ts:55 | tenant middleware |
| GET | //fixtures/:tpp_ref | src/main.ts:118 | tenant middleware |
| POST | //fixtures | src/main.ts:131 | tenant middleware |
| GET | //checks | src/main.ts:212 | tenant middleware |

### risk-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:20 | open (health probe, deliberate) |
| POST | //alerts | src/main.ts:25 | tenant middleware |
| GET | //case-statuses | src/main.ts:115 | tenant middleware |
| GET | //cases | src/main.ts:124 | tenant middleware |
| GET | //cases/:id | src/main.ts:150 | tenant middleware |
| POST | //cases/:id/transition | src/main.ts:179 | tenant middleware |
| POST | //cases/:id/str-draft | src/main.ts:226 | tenant middleware |

### sadc-rtgs-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:27 | open (health probe, deliberate) |
| POST | //payments | src/main.ts:38 | tenant middleware |
| GET | //settlements/:id | src/main.ts:120 | tenant middleware |
| GET | //roadmap | src/main.ts:133 | tenant middleware |

### sandbox-lifecycle-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:105 | open (health probe, deliberate) |
| GET | //applications | src/main.ts:110 | tenant middleware |
| GET | //exit-certificates | src/main.ts:134 | tenant middleware |
| POST | //applications | src/main.ts:150 | tenant middleware |
| GET | //applications/:id | src/main.ts:171 | tenant middleware |
| GET | //applications/:id/requirements | src/main.ts:209 | tenant middleware |
| POST | //applications/:id/requirements | src/main.ts:241 | tenant middleware |
| POST | //application-items/:itemId/review | src/main.ts:294 | tenant middleware |
| POST | //applications/:id/regulators | src/main.ts:321 | tenant middleware |
| POST | //applications/:id/regulators/:regulatorId/review | src/main.ts:347 | tenant middleware |
| GET | //applications/:id/supervisor-positions | src/main.ts:384 | tenant middleware |
| POST | //applications/:id/rail-products | src/main.ts:403 | tenant middleware |
| GET | //application-rejection-reasons | src/main.ts:428 | tenant middleware |
| GET | //exit-onward-paths | src/main.ts:436 | tenant middleware |
| GET | //eligibility-rubrics | src/main.ts:446 | tenant middleware |
| POST | //applications/:id/eligibility-check | src/main.ts:457 | tenant middleware |
| POST | //applications/:id/transition | src/main.ts:529 | tenant middleware |
| POST | //applications/:id/request-info | src/main.ts:644 | tenant middleware |
| POST | //applications/:id/info-received | src/main.ts:663 | tenant middleware |
| POST | //applications/:id/assign-case-officer | src/main.ts:686 | tenant middleware |
| GET | //case-officers/:userId/caseload | src/main.ts:732 | tenant middleware |
| POST | //applications/:id/testing-agreement | src/main.ts:744 | tenant middleware |
| POST | //applications/:id/progress-reports | src/main.ts:855 | tenant middleware |
| GET | //applications/:id/progress-reports | src/main.ts:887 | tenant middleware |
| POST | //progress-reports/:reportId/submit | src/main.ts:911 | tenant middleware |
| POST | //progress-reports/:reportId/review | src/main.ts:955 | tenant middleware |
| POST | //applications/:id/activity | src/main.ts:986 | tenant middleware |
| GET | //applications/:id/activity-summary | src/main.ts:1005 | tenant middleware |
| POST | //applications/:id/exit-certificate | src/main.ts:1027 | tenant middleware |
| POST | //exit-certificates/:id/issue | src/main.ts:1071 | tenant middleware |
| POST | //exit-certificates/:id/revoke | src/main.ts:1100 | tenant middleware |
| POST | //exit-certificates/:id/reject | src/main.ts:1128 | tenant middleware |
| GET | //applications/:id/exit-pack | src/main.ts:1174 | tenant middleware |
| GET | //evidence-packs | src/main.ts:1251 | tenant middleware |
| POST | //evidence-packs | src/main.ts:1264 | tenant middleware |
| GET | //evidence-packs/:id | src/main.ts:1323 | tenant middleware |
| POST | //evidence-packs/:id/ready | src/main.ts:1340 | tenant middleware |
| POST | //evidence-packs/:id/hitl-approve | src/main.ts:1345 | tenant middleware |

### synthetic-data-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:47 | open (health probe, deliberate) |
| POST | //pii-attestation/run | src/main.ts:57 | tenant middleware |
| GET | //pii-attestation/latest | src/main.ts:112 | tenant middleware |
| GET | //catalog | src/main.ts:131 | tenant middleware |
| GET | //merchants | src/main.ts:162 | tenant middleware |

### tokenisation-sandbox-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:14 | open (health probe, deliberate) |
| POST | //assets | src/main.ts:25 | tenant middleware |
| GET | //assets | src/main.ts:43 | tenant middleware |
| POST | //assets/:id/activate | src/main.ts:55 | tenant middleware |
| POST | //mints | src/main.ts:74 | tenant middleware |
| POST | //mints/:id/execute | src/main.ts:106 | tenant middleware |
| GET | //mints | src/main.ts:148 | tenant middleware |

### workspace-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:145 | open (health probe, deliberate) |
| GET | / | src/main.ts:150 | tenant middleware |
| POST | / | src/main.ts:173 | tenant middleware |
| GET | //:id | src/main.ts:258 | tenant middleware |
| POST | //:id/touch | src/main.ts:272 | tenant middleware |
| POST | //:id/reset | src/main.ts:289 | tenant middleware |
| POST | //:id/usage | src/main.ts:331 | tenant middleware |
| GET | //:id/usage | src/main.ts:358 | tenant middleware |
| POST | //:id/emergency-stop | src/main.ts:391 | tenant middleware |
| POST | //sweep-idle | src/main.ts:434 | tenant middleware |
| POST | //:id/transition | src/main.ts:468 | tenant middleware |

---

## 3. Schema inventory

Parsed from 73 migration files: 212 tables, 170 indexes, 2 CHECK constraint(s).

### 3.1 Wiebe-rule conformance candidates (raw counts; Phase 4 turns these into zero-row views)

| Check | Count | Detail |
|---|---:|---|
| Native enums / triggers / cascades / float money | 0 | confirmed by parser and by `npm run schema:audit` (exit 0) |
| CHECK constraints | 2 | `chk_testing_agreements_consumer_cap` in `0005_lifecycle.sql` (appears twice: named + inline) — violates the literal "No CHECK lists" rule |
| Missing `org_id` (non-config tables) | 3 | type_definition, users, sessions |
| Missing `deleted_at` on non-log tables | 30 | type_definition, sandbox_activity_logs, oauth_pushed_authorization_requests, oauth_authorization_codes, oauth_access_tokens, cof_audit_logs, transactions, namqr_transactions, sessions, api_request_traces, cop_audit_logs, namclear_net_positions, niss_settlement_entries, ips_confirmations, niss_liquidity_draws, sadc_rtgs_messages, ledger_postings, emoney_movements, channel_session_steps, dlt_blocks, regulatory_status_checks, certificate_status_checks, electronic_signature_verifications, usf_coverage_gaps, id_verification_checks, consent_data_shares, org_export_artifacts, pii_attestations, sandbox_process_parameters, workspace_usage_event |
| Stateful tables without `_status_log` companion (heuristic) | 18 | regulators, rail_products, application_regulators, ob_payment_order_list, vendor_scorecards, namqr_payloads, gfin_share_records, namclear_batches, niss_settlement_queue, fmi_penalty_notices, ml_notebook_runs, tokenisation_assets, tokenisation_mint_requests, bank_payment_idempotency, listing_openapi_validations, listing_conformance_results, id_verification_requests, consent_requests |
| UUID id-shaped columns without REFERENCES | 182 | expected pattern after `0046` cross-service FK decoupling, but the "unconstrained reference columns" conformance view must define and enforce the intended set |

### 3.2 `docs/schema.md` coverage

`docs/schema.md` (233 lines) is the claimed schema canon. Cross-check against parsed migrations: **104 of 212 tables are not mentioned in it** (all NPS FMI rail tables, ledger tables, sadc/ips/niss/namclear families, exit pack artefacts, ...). Schema canon is stale.

### 3.3 Table list by migration file

- `0001_type_definition.sql`: type_definition
- `0002_organizations.sql`: users, organizations, organization_status_log, organization_members
- `0003_audit_events.sql`: audit_events
- `0004_regulators_rails_rubric.sql`: regulators, rail_products, eligibility_rubric_configs, institutions, institution_status_log
- `0005_lifecycle.sql`: sandbox_applications, sandbox_application_status_log, application_regulators, application_rail_products, testing_agreements, sandbox_activity_logs, exit_pack_artifacts, sandbox_exit_certificates, sandbox_exit_certificate_status_log
- `0006_open_banking.sql`: oauth_clients, oauth_client_status_log, open_banking_consents, open_banking_consent_status_log, oauth_pushed_authorization_requests, oauth_authorization_codes, oauth_access_tokens, cof_audit_logs, ob_payment_order_list
- `0007_synthetic_core.sql`: synthetic_customers, bank_accounts, merchants, transactions, namqr_transactions
- `0009_regulator_directives_committee.sql`: regulator_directives, regulator_directive_status_log, committee_meetings, committee_meeting_status_log
- `0010_marketplace_workspace.sql`: marketplace_listings, marketplace_listing_status_log, vendor_scorecards, corporate_challenges, corporate_challenge_status_log, workspaces, workspace_status_log
- `0011_phase5_extensions.sql`: namqr_payloads, gfin_share_records, dlt_sandbox_sessions, dlt_sandbox_session_status_log, ml_sandbox_sessions, ml_sandbox_session_status_log
- `0015_notifications.sql`: notifications, notification_status_log
- `0018_identity_auth.sql`: sessions
- `0019_api_request_traces.sql`: api_request_traces
- `0020_ml_scorecards.sql`: ml_sandbox_scorecards
- `0024_buffr_reglens.sql`: buffr_reglens_runs, buffr_reglens_run_status_log, buffr_reglens_findings
- `0025_open_banking_pis_cof.sql`: ob_payment_order_status_log
- `0026_confirmation_of_payee.sql`: cop_audit_logs
- `0027_nps_fmi_core.sql`: namclear_participants, namclear_batches, namclear_batch_status_log, namclear_clearing_instructions, namclear_clearing_instruction_status_log, namclear_net_positions, niss_participants, niss_settlement_accounts, niss_settlements, niss_settlement_status_log, niss_settlement_entries, ips_participants, ips_payment_instructions, ips_payment_instruction_status_log, ips_confirmations
- `0028_nps_fmi_cycles.sql`: namclear_settlement_cycles, namclear_settlement_cycle_status_log, niss_settlement_queue
- `0029_nps_fmi_liquidity.sql`: niss_mrr_positions, niss_collateral_positions, niss_liquidity_draws
- `0030_nps_fmi_regulatory.sql`: fmi_authorisation_applications, fmi_authorisation_application_status_log, fmi_designations, fmi_designation_status_log, fmi_penalty_notices, fmi_eft_conduct_attestations, fmi_stp_attestations, fmi_pfmi_self_assessments
- `0031_sadc_rtgs.sql`: sadc_rtgs_participants, sadc_rtgs_settlements, sadc_rtgs_settlement_status_log, sadc_rtgs_messages
- `0032_payment_quotes.sql`: ob_payment_quotes, ob_payment_quote_status_log
- `0033_product_ledger.sql`: ledger_accounts, ledger_journals, ledger_journal_status_log, ledger_postings, reconciliation_runs, reconciliation_run_status_log, reconciliation_breaks, reconciliation_break_status_log
- `0034_risk_cases.sql`: risk_alerts, risk_cases, risk_case_status_log
- `0035_dispute_cases.sql`: dispute_cases, dispute_case_status_log, dispute_evidence_items
- `0036_evidence_packs.sql`: evidence_packs, evidence_pack_status_log, evidence_pack_items
- `0037_policy_evaluations.sql`: policy_definitions, policy_definition_status_log, policy_evaluations
- `0038_namqr_trust.sql`: namqr_trust_checks, namqr_trust_check_status_log
- `0039_card_rail.sql`: card_authorizations, card_authorization_status_log
- `0040_emoney_trust.sql`: emoney_trust_accounts, emoney_wallets, emoney_wallet_status_log, emoney_movements, emoney_float_reconciliations, emoney_float_reconciliation_status_log
- `0041_channel_playbooks.sql`: channel_sessions, channel_session_status_log, channel_session_steps
- `0042_nps_roadmap_ritual.sql`: nps_roadmap_reviews, nps_roadmap_review_status_log, nps_roadmap_commitments
- `0043_regulatory_economics.sql`: economics_fee_standards, economics_fee_observations, economics_conformance_runs, economics_conformance_run_status_log, economics_alerts, economics_capital_snapshots, economics_licence_obligations, economics_licence_obligation_status_log
- `0045_namqr_and_bank_status_logs.sql`: bank_account_status_log, transaction_status_log, namqr_transaction_status_log
- `0047_dlt_ml_tokenisation_runtimes.sql`: dlt_blocks, ml_notebook_runs, tokenisation_assets, tokenisation_mint_requests, tokenisation_mint_status_log
- `0048_regulator_mou.sql`: regulator_mou, regulator_mou_status_log
- `0050_regulatory_status_simulation.sql`: regulatory_status_fixtures, regulatory_status_fixture_status_log, regulatory_status_checks
- `0051_csp_accreditation.sql`: csp_accreditations, csp_accreditation_status_log
- `0052_digital_certificates.sql`: digital_certificates, digital_certificate_status_log, certificate_status_checks
- `0053_electronic_signatures.sql`: electronic_signatures, electronic_signature_status_log, electronic_signature_verifications
- `0054_atm_network.sql`: atm_terminals, atm_terminal_status_log, atm_transactions, atm_transaction_status_log
- `0055_usf_infrastructure.sql`: usf_towers, usf_tower_status_log, usf_subsidy_disbursements, usf_subsidy_disbursement_status_log, usf_coverage_gaps
- `0058_reference_bank_replay_and_fault_scenarios.sql`: bank_payment_idempotency
- `0059_marketplace_interoperability.sql`: listing_openapi_validations, listing_conformance_results
- `0061_identity_workspace_lifecycle_hardening.sql`: api_keys, api_key_status_log
- `0069_digital_id_verification.sql`: id_verification_requests, id_verification_status_log, id_verification_checks
- `0070_consent_manager.sql`: consent_requests, consent_status_log, consent_data_shares
- `0072_marketplace_listing_billing.sql`: marketplace_fee_schedule, marketplace_listing_invoices, marketplace_listing_invoice_status_log
- `0073_evaluation_invites.sql`: evaluation_invites, evaluation_invite_status_log
- `0074_workspace_compute_and_org_export.sql`: org_export_artifacts
- `0075_pii_attestations.sql`: pii_attestations
- `0077_namfisa_sandbox_process.sql`: sandbox_process_parameters, sandbox_application_items, sandbox_application_item_status_log, sandbox_progress_reports, sandbox_progress_report_status_log, application_regulator_review_log
- `0078_financial_intelligence.sql`: fi_sanctions_list_entries, fi_sanctions_screenings, fi_sanctions_screening_status_log, fi_str_reports, fi_str_report_status_log
- `0080_regulatory_corpus_and_mou_commitments.sql`: buffr_reglens_instruments, buffr_reglens_provisions, buffr_reglens_finding_status_log, regulator_mou_commitments, regulator_mou_commitment_status_log
- `0081_api_key_scope_expiry.sql`: api_key_dataset
- `0083_workspace_usage_metering.sql`: workspace_usage_event
- `0084_break_glass_access.sql`: break_glass_grant, break_glass_grant_status_log
- `0085_key_management.sql`: managed_key, managed_key_status_log, managed_key_use_log
- `0086_workspace_egress.sql`: egress_decision_log

---

## 4. Dependency and secret inventory

- Dependencies across all 55 manifests: **649, all exact-pinned (649/649)**. `package-lock.json` committed, not gitignored. `guard:security` / `ci:static` exit 0 (no critical npm audit findings).
- Environment variable names referenced in code: 60 distinct (`DATABASE_URL`, `REDIS_URL`, `KMS_MASTER_KEY`, `KMS_AUDIT_MASTER_KEY`, `NAMQR_SANDBOX_PRIVATE_KEY/PUBLIC_KEY`, `SANDBOX_ALLOW_HEADER_TRUST`, `SANDBOX_CLOCK_ISO`, 35 `UPSTREAM_*`, feature gates `DIGITAL_ID_REQUIRED`, `DIGINAM_EVIDENCE_REQUIRED`, `POLICY_FAIL_CLOSED`, `ECONOMICS_FAIL_CLOSED`, `WORKSPACE_COMPUTE_*`, `EGRESS_PROXY_URL`, `NEXT_PUBLIC_*`).
- Full-history secret scan (all 3 commits, `git log -p`): **no key material**. Patterns checked: private-key headers, AWS/GCP/Slack/GitHub/OpenAI/Google key shapes, `password=`/`api_key=` literals, long `NAME=value` tokens. Only hit: code that parses `SPRITECOOK_API_KEY=` from a local env file (the value never appears).
- Worktree secret scan (excluding `.env*`, locks, binaries): no hits.
- `.env` and `.env.local` exist locally with `DATABASE_URL`, `REDIS_URL`, `SPRITECOOK_API_KEY`, `BUFFR_AIS_URL`, `NEXT_PUBLIC_*` — both correctly gitignored (`.gitignore:4-5`); never committed in history (checked `--diff-filter=A`).
- Hardcoded credential literals in `apps/`+`packages/` TS: none. Dev-only `buffr:buffr` credentials appear in `docker-compose.yml` (dev database).

---

## 5. Dead-code and duplication register

Tooling (all run this date):
- `knip` 6.41.0 (npx, not added to the repo):
  - Unused dependencies: **44** — `pg` in 43 service manifests (services read the pool via `@buffrsandbox/db`; verify before removal), `socket.io-client` in `apps/web`.
  - Unused devDependencies: **46** — `@types/express`/`@types/pg` across services, root `vitest` (root runs `turbo run test` which invokes each package’s own runner; verify).
  - Unused exports: **3** — `apps/marketing/components/marketing/visuals.tsx`: `ProductLayersSchematic`, `SectionVisual`; `apps/marketing/lib/urls.ts`: `DATA_URL`; `apps/niss-service/src/liquidity.ts`: `CONFIGS`.
  - Unused exported types: **2** — `niss-service` `PaymentOutcome`; `policy-service` `RuleOutcome`.
- `jscpd` 4.0.5 (15 lines / 50 tokens, strict, gitignore-aware): 127 TS files, 22,298 lines analysed, **86 clones, 5,240 duplicated lines (23.5%)**. Concentrations: `apps/web` + `apps/marketing` (page/section boilerplate), token-introspection block shared by `ais`/`cop`/`pis`/`cof`, `bank-simulator-service` internal payment-handler repeats.
- TODO/FIXME/XXX/"implement later"/"coming soon" across `apps` + `packages`: **0**.
- Commented-out-code heuristic (`// const|import|export|function|return|app.`) in TS: **0**.

---

## 6. Naming audit vs source-name dictionary (initial pass)

Dictionary tokens tested: `psd[-_]\d+`, `iso\d+`, `bopcus`, `chapter[-_ ]\d`, `act_\d_of`, `notice`, `gazette`, `masterclass`, `zena`, `pol_`, vendor prefixes (`aws|azure|gcp|twilio|sendgrid|okta|stripe`).

Findings:
- **No provenance-shaped table or column names** except two that exist to represent the source instrument itself (allow-list category): `csp_accreditations.notice_reference`, `buffr_reglens_instruments.gazette_reference`.
- **No provenance-shaped route paths.**
- PSD citations appear only as: migration comments, `type_definition` metadata rows (`{"psd":"PSD-3"}` — regulatory-instrument rows, allow-listed), runtime citation strings in `economics-service` (instrument representation, allow-listed), and service-header comments.
- `masterclass`/`B9` provenance appears in header comments and two UI description strings in `apps/web` (copy provenance, allow-list-candidate; decide policy in Phase 2).
- Existing guard `scripts/naming-unbundle-audit.sh` already fails the build on non-domain-first migration filenames and on cross-service SQL reads.
- Still to build (Phase 2): the full dictionary file with allow-list reasons and the CI identifier scan.

---

## 7. Gap register

Owners are recorded by role because the repository contains no owner registry — creating one is itself gap G-001.

| ID | Gap | Evidence (this run) | Owner (role) | Exact next action |
|---|---|---|---|---|
| G-001 | No owner registry | The spec requires an owner and a named next action on every gap; no OWNERS/steering doc exists in the repo. | Platform lead | Create `docs/owners.md` (or steering charter) naming the accountable owner per service and per control family, before Phase 1 closes. |
| G-002 | Uncached test run fails | `npx turbo run test --force` exits 1: `bank-simulator-service` 4 tests skipped, 2 files failed — (a) needs Docker Postgres role `buffr` (absent in this env), (b) stale `dist/main.test.js` picked up by vitest -> "Vitest cannot be imported in CommonJS". Spec gate "all tests pass, zero skipped tests" is red on a clean machine. | Platform lead | Exclude `dist/` from vitest include patterns; provision the DB (compose or testcontainer) in CI; make the integration suite self-provisioning; then re-run forced tests to green. |
| G-003 | No OpenAPI contract anywhere | Spec 19 + acceptance gate "OpenAPI complete": 0 contract files for 392 routes. | API owner per service | Add `openapi.yaml` per service (or a generated contract via Nest swagger at build), plus a CI parity check route->path. |
| G-004 | No a11y audit | Spec gate "a11y audit pass" has no tooling in `scripts/` or CI. | Frontend owner | Add an axe/playwright a11y run for `apps/web` + `apps/marketing` in `ci:static`. |
| G-005 | Conformance views (spec 17.2) not implemented | The 20 zero-row views do not exist; `schema-audit.sh` covers only enums/cascade/trigger/audit-RLS/money/status-log companions. Raw candidate counts are in section 3.1. | Database owner | Create the views in a migration + a test asserting zero rows; resolve each candidate (1 CHECK constraint, 30 missing `deleted_at`, 18 stateful-no-status-log, 182 unconstrained id columns, 3 missing `org_id`) by fixing schema or documenting an allow-listed exception per view. |
| G-006 | Header-trust default allows unauthenticated gateway requests | `SANDBOX_ALLOW_HEADER_TRUST !== "false"` -> default demo mode: any caller can set `x-org-id` without a session. Spec Phase 1.5 requires production start-up to refuse unsafe defaults. | Security owner | Default-deny outside explicit dev profile; refuse boot when `NODE_ENV=production` && header-trust on; add a boot-guard test. |
| G-007 | Four services expose routes with no service-level auth | `buffr-reglens-service` (POST run + HITL), `notification-service` (POST send), `institution-service`, `observation-deck-service` have no tenant middleware; all bind 0.0.0.0 and compose publishes their ports directly, bypassing the gateway. | Security owner | Add tenant middleware (or gateway-only binding: remove host port publishes, bind loopback) and an auth test per route. |
| G-008 | RegLens is a scaffold | `buffr-reglens-service/main.ts` states stub run; no finding lifecycle (`detected->published`) or corpus pipeline implemented behind it. | RegLens owner | Port the corpus/finding pipeline; implement lifecycle tables + status logs + HITL interrupt surviving restart (spec 13.3), with tests. |
| G-009 | Component library incomplete (spec 20.4) | 15/27 required primitives exist in `apps/web/components/ui.tsx`; 12 domain primitives (EvidenceCard, ProvisionQuote, FaultScenarioPicker, RailStateTimeline, ConsentScopeBadge, RegulatorDecisionPanel, ExitEvidencePanel, RegLensFindingCard, WorkspaceStatusCard, VendorScorecard, CapabilityStatusBadge) are absent repo-wide. | Frontend owner | Implement the 12 in `components/ui.tsx` (or a documented domain-primitives module) with usage in at least one real screen each. |
| G-010 | Unused dependencies | knip: 44 unused deps + 46 unused devDeps (see section 5). | Platform lead | Prove absence of use (dynamic require/import, docker, scripts), then remove one commit per manifest, `npm ci` + build + tests green. |
| G-011 | Duplication above threshold | jscpd: 86 clones / 5,240 lines / 23.5% at the spec threshold; hotspots listed in section 5. Spec requires a CI duplication gate. | Platform lead | Extract shared capability modules (token introspection, payment handler, page scaffolds) by rule of three; add `jscpd` to CI with an agreed threshold and a falling count. |
| G-012 | Spec deliverables missing | No wireframe pack, journey maps, pilot charter, co-investment model, supervisor packets, evidence-pack template, synthetic data dictionary, architecture diagrams, or statement of applicability in `docs/`. | Product owner | Create the Phase 5/8 documents as dated, owned files; track in this register. |
| G-013 | Governance documents absent (spec 23.3) | No steering charter, withdrawal rule, data cut-over rule, processor register, risk register, incident runbook, restore drill record, vendor register, evidence calendar. | Governance owner | Produce each as a dated, signed document; run and record the restore drill and tabletop (spec Phase 8). |
| G-014 | `docs/schema.md` canon stale | 104 of 212 tables in migrations are undocumented (section 3.2). | Database owner | Extend `docs/schema.md` to full coverage and add a CI check that every parsed table appears in it. |
| G-015 | Test-floor coverage vs spec | Only 10 test files exist (6 test tasks). Requirements like tenant isolation, role isolation, audit immutability, idempotency replay, egress allow-list have (at most) partial coverage; the spec requires a per-requirement identifier mapping. | QA owner | Build `docs/requirement-check-map.md` (requirement id -> check id -> CI job), then fill the red rows starting with tenant/role isolation and audit immutability. |
| G-016 | Boot hardening unverified | Spec Phase 1.5 (refuse default password / empty signing key / wildcard CORS / non-TLS DB) — no boot-guard found in service `main.ts` files; `KMS_*` and `NAMQR_SANDBOX_PRIVATE_KEY` have no empty-value guard located. | Security owner | Add shared start-up guard in `packages/config` (or auth) invoked by every service; test each refusal path. |
| G-017 | MFA enforcement unverified | `mfaRequiredForRole` exists in `packages/auth`, but no check proves MFA is enforced on privileged accounts end-to-end. | Security owner | Add an integration test: privileged session without MFA factor is rejected; record in requirement map. |
| G-018 | Cross-service national simulation not executable (spec Phase 6) | No end-to-end scenario test exists (connected citizen, multi-supervisor, RegLens->publication, vendor scorecard). | QA owner | Build an E2E suite (compose up + scenario scripts) after Phases 2-5; blocked on G-002 test infrastructure. |

### Gate status snapshot (end of Phase 0)

| Spec gate | Status | Evidence |
|---|---|---|
| `ci:static` guards | PASS | exit 0, 2026-10-13 |
| Schema rules (enums/triggers/cascade/float) | PASS | parser + `schema:audit` |
| All tests pass, zero skipped (clean run) | FAIL | `turbo run test --force` exit 1 (G-002) |
| OpenAPI complete | FAIL | 0 contracts (G-003) |
| a11y audit | FAIL | no tooling (G-004) |
| Conformance views zero | FAIL | views not implemented (G-005) |
| Secret scan clean | PASS | history + worktree scans, 2026-10-13 |
| Dependency scan clean | PASS | pinned 649/649, no critical audit |
| Component-library audit | FAIL | 12/27 primitives missing (G-009) |
| Tenant/role isolation, audit immutability, egress tests | UNPROVEN | partial coverage only (G-015) |

---

## 8. What Phase 0 could not verify

- Live route behaviour (auth rejections, rate limits, idempotency replay) — no services started in this phase; belongs to Phase 1 probes and G-015 tests.
- Database-level grants (application role UPDATE/DELETE refusal on log tables) — no DB connection exercised; defer to Phase 4.3.
- Whether `pg`/`@types/*` removals are safe (dynamic references, docker runtime) — spot-check required in Phase 3 before any deletion.
- MFA and boot-hardening claims — G-016/G-017.

## Phase 1 corrections (2026-10-14)

This register is the Phase 0 snapshot and stays as written above. Where Phase 1 found a Phase 0 statement
to be wrong or since changed, the correction is here. Live status is in `docs/gaps/gap-register.md`.

| Phase 0 statement | Correction | Evidence |
|---|---|---|
| Duplication is 23.5% (86 clones, 5,240 lines) | Not reproducible with the stated parameters (jscpd 4.0.5, 15 lines, 50 tokens). Measured 0.86% (14 clones, 298 lines, 210 files). The earlier run most likely included build output or a different file set. | `npx jscpd` 2026-10-14; G-011 |
| Four services expose unauthenticated routes | Five. `audit-service` also accepted unauthenticated `POST /events` and `GET /events` on a published port. Found by the route inventory. | G-019 |
| `docker-compose.yml` is usable | The file was not valid YAML (two services spliced into `open-banking-service`'s `depends_on`). Repaired. | G-020 |
| `package-lock.json` matches the manifests | It was stale (Nest 10 pinned while manifests say 11). Regenerated. | `npm install --package-lock-only` |
| Stateful tables without a status log: 18 | 17 by the view definition (singular and plural companion names accepted). | `conformance_missing_status_log` |
| Missing `deleted_at`: 30 tables | 6 after excluding 25 write-once tables and configuration as recorded exceptions. | `docs/schema-conformance-exceptions.md` |
| 15 of 27 UI primitives exist | 16 exist and are all in use; 11 are missing. | `docs/design/component-register.md` |
| 2 CHECK constraints on `testing_agreements_consumer_cap` | One CHECK constraint existed (a numeric range). It encoded a policy limit and was moved to configuration. | migration `0088` |
| Test failures: missing `buffr` role and stale `dist/main.test.js` | Both resolved. Forced run: 7/7 tasks, 89 tests, 0 skipped. | G-002 |
| `NODE_ENV`, signing key and demo credential boot checks | Signing key is not applicable (sessions are opaque hashed tokens, no JWT). No demo-credential flag exists. | G-016 |

