---
status: canonical
owner: Security owner
last_reviewed: 2026-12-20
binding_standard: buffr-ai/BUFFR_SECURITY_STANDARD.md revision 5 (2026-11-02)
supersedes: docs/security-setup.md, docs/security/identity-service-route-classification.md, docs/security/tenant-lookup-allowlist.json, docs/security/
superseded_by:
---

# SECURITY

How the Buffr Security Standard applies to Buffr Sandbox. The binding standard is `buffr-ai/BUFFR_SECURITY_STANDARD.md` (revision 5: revision 4 of 2026-10-14 plus section 27 of 2026-11-02) with `buffr-ai/BUFFR_SOC2_PROGRAMME.md`; this file states what is built here, what is not, and the gates. Vulnerability reporting: root `SECURITY.md`. Supply-chain and setup: §6–§7. Service ownership and unbundle rules: `docs/ARCHITECTURE.md` (standing boundary rules + §6).

## 1. Claim language

State only what evidence supports. "Implemented" means a passing check exists and is cited in the gap register. Never write "certified", "compliant", "approved" or "audited" without the instrument and date. The platform issues no licence and takes no regulator decision; exit evidence is not a licence. All **dataset and simulation** content is synthetic (standard EN-6); no real personal data enters those tables. Platform operational records (accounts, organisation rows, support, logs) are a separate class: until cut-over, use synthetic demonstration identities only (PRD Progression, operational data classification; gap G-068). The standard's EN-6 governs the dataset and simulation tables only. The rule for platform records is carried by G-068, not by EN-6.

The words are enforced in product-facing copy by `npm run guard:claims` (`scripts/claims-lint.mjs`): the marketing and console copy modules, the About share bundle and every page source may not call the platform, a module or a result compliant, certified, audited, licensed or guaranteed, or name SOC 2 or ISO 27001, unless the string denies it (it holds a negation word) or has an entry in `scripts/data/claims-allowlist.json` with a reason and a citation. The guard has a self-test and a mutation proof; policy documents are outside its scope because they state these rules.

Section 27 of the standard (customer agreements and customer portals) is adopted here as SHOULD. It becomes MUST when the first customer signs an order form. Until then the state is "not drafted, not assessed route by route" (G-072).

## 2. Control families (standard section in brackets)

| Family | Buffr Sandbox application | State (dated where re-checked) | Evidence |
|---|---|---|---|
| Authentication [4.1-4.3] | Opaque hashed session tokens, TOTP MFA, step-up for regulator decisions, API keys with expiry policy. The console signs in through real sessions held in an httpOnly cookie (section 12, DEC-33) | Built. A privileged session without MFA is refused by every route but `/me`, `/mfa/enroll` and `/mfa/verify` (`apps/identity-service/src/auth-flows.test.ts`); console sign-in and MFA verified over HTTP 2026-11-10 (7 of 7); browser journeys 12 of 12 2026-11-11 (G-071 remaining: more A dispositions on B/C routes). Passwords are stored as Argon2id (PHC string, 19 MiB, 2 passes, 1 lane, `packages/auth/src/password.ts`); a hash from the earlier scrypt scheme or a weaker Argon2id one is rewritten after the next correct sign-in and a wrong password rewrites nothing (`apps/identity-service/src/password-rehash.test.ts`, mutation proof recorded 2026-11-10). Self-registration is limited per forwarded source address (20 per hour, then 429). The runtime is Node 24.9.0 (the built-in `crypto.argon2` needs 24.7 or later): every Dockerfile, CI and `engines` agree. Sign-in is throttled per typed account name (10 failures in 15 minutes, then 429 `too_many_attempts`; an unknown name answers like a real one; a success clears the count): `packages/auth/src/login-throttle.test.ts` 4 of 4 and `apps/identity-service/src/login-throttle.test.ts` 3 of 3 against the real service, with a mutation proof. The limit is per instance (shortcut noted in `login-throttle.ts`). The standard also asks for Argon2id (PW-1); the identity service uses scrypt with a 16-byte salt, which PW-1 allows to remain and requires rehashing at next sign-in: rehash is not built (G-073) | `packages/auth`, `apps/web/live/console-session.live.test.ts` |
| Third party access (OAuth and OpenID Connect) [4.1, 4.4, 10] | `oidc-service`: client authentication on every client endpoint (secret, signed assertion or certificate thumbprint), pushed requests with S256 PKCE only, exact redirect match, single-use codes whose replay revokes the grant, 15-minute access tokens and rotating refresh tokens (a replayed token revokes the family, every access token and the consent), tokens, codes and registration tokens stored only as SHA-256 hashes, ES256 ID tokens signed with a key held encrypted by key management, certificate-bound tokens when the TLS terminator sets `x-client-cert` and `OIDC_TRUST_CLIENT_CERT_HEADER=1`. Consent changes are audited before they happen; the customer approves with a session and strong authentication, and receives a signed receipt (key-management HMAC, purpose `CONSENT_RECEIPT`) | Built, 20 integration tests (`apps/oidc-service/src/oidc.test.ts`); shortcut: client assertion `jti` replay memory is per instance | G-033 |
| Authorisation and tenancy [4.4] | `org_id` on every operational table and query; role gates; per-route classification (§9 for identity-service) | Built; 698 of 698 route refusals; `guard:tenant-lookup` fails any id-only tenant lookup that is not allow-listed with a reason (`docs/SECURITY.md` §10) and any bare service-to-service `fetch`; accreditation decisions need a named CRAN user | G-007, G-015, G-021 |
| Header trust, CORS, boot [4.9] | Header trust only if `SANDBOX_ALLOW_HEADER_TRUST` is exactly `true`; `enforceBootGuard` in every service through `startService` and `hardenService` refuses insecure production boot (header trust, wildcard CORS, missing DB URL or `sslmode`, missing secrets) | Closed | G-006, G-016 |
| Audit [4.5] | Append-only `audit_events` with signature chain; writes need `SANDBOX_SERVICE_TOKEN`; reads need a tenant session | Closed: writes need the service token and a failed audit write fails the action (`packages/audit`) | G-019, G-031 |
| Encryption and keys [4.6] | `key-management-service` wraps data keys and logs every use; TLS database URL required in production | Built | `managed_key*` tables |
| Secrets [4.7] | No secret in code; `.env.local` gitignored; pattern scan in CI | Pattern and entropy scans clean (`scripts/entropy-scan.mjs`, run by `guard:secrets`) | G-028 |
| Abuse controls [4.8] | Gateway rate limits by route class (sign-in and token routes 10 a minute per client address, writes 120, reads 600), 429 with `Retry-After`; request ids on every call; timeouts, bounded retries of reads and a circuit breaker between services; statement timeout and pool limits; token-gated `/metrics` | Built 2026-10-16. The limit is per gateway instance, and behind a proxy `GATEWAY_TRUST_PROXY_HOPS` must be set so the real client address is used | `packages/auth/src/resilience.test.ts`, `docs/PRD.md § Operations` 5.1 |
| Money paths [4.10] | NUMERIC(15,2) with currency, double-entry ledger, reversal rows, reconciliation | Built in ledger and rails; target checks in DATABASE.md | DATABASE.md |
| Delivery [4.11-4.12] | Exact pins, committed lockfile, 7-day cool-down, `ignore-scripts`, IOC hook, `guard:security` | Built | §6 |
| Incident response [5], recovery [6] | Runbooks and restore drill | Written (`docs/PRD.md` § Operations 7 and § Governance 13, 16). Restore drill run 2026-11-04 on a Neon branch of the dev database: it does not prove point-in-time restore or recovery in a Namibian production environment. No tabletop exercise held (IR-9, IR-17). Incidents are recorded and tracked by `governance-service` since 2026-11-10 (class taxonomy, severity levels 0 to 3, the 24-hour, 5-hour and 72-hour clocks held as configuration, closing needs a lessons-learned event and fresh MFA; 18 tests). The clocks show what is due: nothing is sent to any authority. The tabletop, the 5-hour drill and the NAM-CSIRT contact are not practised (IR-9 to IR-14) | G-073, G-061 |
| Privacy and deletion [7, 8] | Data requests, disposition tasks, tombstones (target tables) | Tables built (migration 0096) and verified by `db:target:verify`. `governance-service` owns these tables since 2026-11-10 but has no routes for them yet, so no deletion workflow runs (DL-1 to DL-20 not met) | DATABASE.md section 13, G-073 |
| Vendors [9] | `vendor_register_entries` (processors and suppliers), written by `governance-service` | Wired 2026-11-10: entry, status log, review date with an overdue filter, approval and withdrawal need fresh MFA. Two entries (Neon, Vercel) with the data processing agreement and assurance report marked not confirmed. The connection register (VD-7) and the asset inventory (GV-14) need the register design (G-075) | G-073, G-075 |
| Evidence and signatures [10] | `evidence_items` with content hash; evidence packs; simulated e-signatures | Evidence packs and the electronic-evidence interceptor are built and tested. `evidence_items` is built (0095) but no service writes it. `incidents` and `incident_status_log` likewise have no writer | DATABASE.md, G-073 |
| Schema rules that carry security [11] | 25 conformance views, immutable logs, no triggers | The 25 views read zero and `db:target:verify` reports 32 checks all zero (2026-11-10). The `users` and `sessions` identity exceptions are registered (review date 2027-01-14). Ten view definitions still need the Database owner (G-005) | DATABASE.md section 12, `docs/TESTING.md` |
| AI controls [12, 17] | RegLens findings never publish without a named human approver with fresh MFA; citations are grounded in corpus chunks; machine verification only where a requirement is machine-verifiable; the model path uses `modelFetch` (no service credentials, no redirects, mandatory timeout) | Lifecycle built and tested. The model is advisory and not approved (G-008). Not built: AI inventory rows (AIG-1), bias tests (AIG-6), stored explanations (XA-1), a kill switch (AIG-12) | G-008, G-073, `conformance_unapproved_reglens_publications` |
| API design [18] | See `docs/API.md` | Partial | G-003 |
| Electronic evidence [ETA s21, s24(1)(c), s25(3), s29, s32] | `evidenceInterceptor` in `hardenService` writes an audit event before every state-changing request in every service: actor, organisation, route, time of receipt, authentication mode, SHA-256 of the body (never the body). Fails closed (503 `audit_unavailable`) | Built 2026-11-04; `packages/db/src/evidence.test.ts` 3 of 3; `guard:legal-basis` with self-test and mutation proof; consent test shows a consent is not created when the trail is down | `docs/ARCHITECTURE.md` section 10 |
| National incident guidelines (NAM-CSIRT, 2026) [GV-15, GV-16, VM-5 to VM-7, VD-7, IR-10 to IR-17] | Classification matrix and taxonomy as configuration, TLP label on shared reports, quarterly vulnerability assessment, privileged access matrix, annual self-assessment | Not built or not practised. Several rows need only configuration tables. Say "aligned to" only after a self-assessment exists | G-073 |
| Customer agreements and portals [27, CT, PT] | Master terms, security schedule, order forms; step-up and kill switch on any portal action | Not drafted and not assessed (SHOULD until the first customer signs) | G-072 |
| Code quality, naming and writing [20, 21, 22] | `guard:naming`, dead-code and duplication gates, copy lint | Gates built. Dead code and duplication are zero only when the whole tree is clean (see `docs/TESTING.md`). Copy lint covers marketing only. No docstring or schema-comment lint | G-074 |

### 2.7 National incident guidelines: product mapping

The standard's section 2.6 maps the guidelines to requirement ids. This table says where each one stands in the product.

| Domain | Requirement ids | Product state | Gap |
|---|---|---|---|
| Plans, roles, contact list | IR-1, IR-14 | Runbooks exist. No NAM-CSIRT entry and no tested out-of-hours contact | G-073 |
| Know your assets | GV-14 | No asset inventory. The vendor register is empty | G-073 |
| Know your vulnerabilities | VM-1 to VM-6 | `npm audit` and dependency pins run in CI. First quarterly report to the owner written 2026-11-10 (section 12a); no external penetration test | G-073 |
| Know your threats | VM-7 | Procedure written 2026-11-10 (section 12a); the NAM-CSIRT contact is not yet named | G-073 |
| Third parties and connections | VD-1 to VD-7 | Registers built, empty | G-073 |
| Privileged users | GV-16 | Role gates and MFA exist. No access control matrix with review dates | G-073 |
| Detection and monitoring | LG-1 to LG-5 | Audit trail and metrics exist. No alert delivery and no weekly review record | G-038 |
| Incidents | IR-1 to IR-17 | `incidents` tables built but not written by any service. Classification and drills not practised | G-073 |

## 3. Workspace and egress

Innovator workspaces are containers on one internal Docker network each: nothing is published on the host, `workspace-ingress-service` is the only way in (one host per app, one-time ticket, per-host session) and `egress-proxy-service` the only way out, with a default-deny allow-list and a logged decision per request (`egress_decision_log`). Detail in section 9, Workspace access and isolation. Break-glass access is a time-bound `access_grants` row (type BREAK_GLASS) with a stated reason and a decision by a second person.

**Production control (DEC-35, G-083).** The proxy is a secondary audit record, not the primary control: traffic that does not honour `HTTP_PROXY` (raw sockets) bypasses it. The primary control is topological and CNI-enforced: a default-deny Ingress+Egress `NetworkPolicy` per sandbox namespace, applied by Cilium or Calico (Flannel does not enforce). Always-blocked destinations (cloud metadata `169.254.169.254`, link-local, RFC1918, the Kubernetes API service CIDR, runtime sockets) are encoded as config at the network layer, not only in the proxy. DNS must be explicitly allowed or name resolution fails in a way that looks unrelated. FQDN allow-listing (e.g. a partner-test host) uses Cilium `toFQDNs`. The adversarial suite (`scripts/workspace-egress-adversarial-harness.mjs --run`) must show a raw socket failing before G-059 closes. Until that evidence exists, the single-host Docker model stays prepare-only.

**Runtime placement (DEC-35).** Untrusted workspace and notebook pods run under a Kata `RuntimeClass` so the isolation boundary is a guest kernel, not a shared host kernel; the 53 platform services stay on runc. Workspace pods carry `readOnlyRootFilesystem: true` with writable `emptyDir` only (`/tmp`, `/home/coder`), `automountServiceAccountToken: false` on a dedicated ServiceAccount, host namespace flags off, `seccompProfile: RuntimeDefault`, and `capabilities.drop: [ALL]`. `scripts/guard-k8s-isolation.mjs` ratchets those invariants in CI and in the `pre-push` hook. No cluster exists today, so this is a written control, not an applied one (G-083).

## 4. Security gates (run before merge)

`npm run ci:static` (schema audit, licence guard, NAMPOST boundary, naming, `guard:security`, copy guard, migration check, OpenAPI coverage, secret scan, table-map check, duplication, dead code), `npm run test`, `npm run sweep:routes`, and for schema changes `npm run db:target:verify`. A gate is never weakened to pass; a failure past retry is reported with the spec value against the actual value.

## 5. Statement of applicability

Written in `docs/PRD.md` § Governance 12. Owned by the Governance owner. The document set is complete; supervisor signatures remain G-054. The statement is not a conformity claim, and no file in this repository describes the platform as certified or compliant.

## 6. Supply-chain and developer setup

Aligned with the workspace Development Security Setup brief (`Security_Setup.pdf`). Canonical habits: exact dependency pins, committed lockfile, `ignore-scripts`, 7-day cool-down on new npm versions, IOC pre-commit scan, `npm audit` before deploy.

```bash
npm run guard:security    # self-audit script
npm run ci:static         # schema + naming + security audit
```

Wire the IOC hook inside this repo (one time per clone):

```bash
git config core.hooksPath .githooks
chmod +x .githooks/pre-commit
```

Global npm (developer machine):

```bash
npm config set ignore-scripts true
# Rebuild native addons explicitly when needed:
# npm rebuild <pkg> --ignore-scripts=false
```

### Posture

| Control | Status |
|---|---|
| `package-lock.json` committed | Yes |
| Exact pins in `package.json` (no `^` / `~`) | Enforced by `guard:security` |
| `npm ci` in Docker | Yes — root lockfile + `scripts/docker/sync-service-dockerfiles.sh` |
| Next.js RSC patch floor | `15.5.24` (pinned `15.5.29`, DEC-23) |
| NestJS | `11.2.7` pinned on all 30 services that depend on it (Express 5), checked 2026-11-10. `@nestjs/platform-express` 11.2.7 declares an exact `multer` 2.4.0 pin; the root override installs `multer` 2.5.0 (G-053 stays open until Nest itself moves the pin). Nest 12 is ESM-only and needs a module migration first |
| `npm audit` (2026-12-19) | 0 vulnerabilities across 694 packages, 0 critical / high / moderate / low. Root overrides added `vite` 8.3.8 (published 2026-11-11, outside the 7-day cool-down) and `semver` 7.8.6 (published 2026-11-02), clearing the Vite RCE (critical) and semver ReDoS (moderate) advisories. Re-check at every release |
| Dev/test database | Neon project `buffrsandbox`, synthetic data only, connection string in gitignored `.env.local` |
| Security headers + restricted CORS | **Done 2026-11-10 (G-057, DEC-28, no Helmet).** `securityHeadersMiddleware` (`packages/auth/src/security-headers.ts`) runs in `hardenEdgeService` (gateway and deck proxy): nosniff, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, a Permissions-Policy denying camera, microphone, geolocation, payment and usb, `Cross-Origin-Resource-Policy: same-site`, API CSP `default-src 'none'; frame-ancestors 'none'`, HSTS only over HTTPS, no `X-Powered-By`. CORS stays `corsOptions()`. `apps/web` sets the same set plus the console CSP in `next.config.js` (section 11). Evidence: `docs/TESTING.md` |
| Secrets in env only | Yes (`.env` gitignored; see `.env.example`). Real secret management is part of G-061 |
| Pre-commit IOC scanner | `.githooks/pre-commit` |

### Dependency rules

1. Never add `^` or `~` to `package.json`.
2. Wait 7 days after publish before bumping a dependency.
3. Never `npm update` blindly — check changelog and publisher on npmjs.com.
4. If `package-lock.json` changes without an intentional dep change, investigate before commit.

### Deploy gate

Before production deploy:

```bash
npm run guard:security
npm audit --audit-level=high
npm run build
```

Block on critical/high unless explicitly approved and documented.

Documented approval (owner, 2026-11-10, DEC-28, gap G-053): until `@nestjs/platform-express` pins `multer` 2.5.0 or later, `npm audit --audit-level=high` may fail solely on the two advisories that arrive through that transitive pin. The vulnerable path is unused: no service imports `multer` or a file interceptor (`grep -rn "FileInterceptor\|multer" apps/*/src packages/*/src` returns nothing). The approval covers only that advisory. Any other high or critical finding still blocks the deploy, and the audit gate stays enabled. Re-check at every release and monthly (evidence calendar) and withdraw this approval when a Nest 11 release pins `multer` 2.5.0 or later or the services move to Nest 12.

## 7. Isolated test environment (sourcing shortlist)

Companion to Annex C of `buffr-ai/reglens/reglens/docs/national-sandbox-framework.md` (vendor-neutral). Names below are candidates from general knowledge. Pricing, residency, licence terms and release dates are NOT verified. Check each against Annex C.1 and the 7-day cool-down before adopting.

| Need | Candidates to evaluate | Notes |
|---|---|---|
| Synthetic data generation | Rule-based generation (current), Synthetic Data Vault + SDMetrics (read LICENSE), commercial tabular tools | Institution agreement and re-identification test; every route passes the seed scan |
| Console and notebooks | JupyterHub, self-hosted browser IDE, Marimo | Pin libraries; egress allow-list; no shared storage |
| Workspace isolation | User-space kernel sandboxing, microVMs, per-tenant namespaces with network policy | Per-workspace quotas and teardown records |
| Identity and API keys | `identity-service` `api_keys` (hashed, prefix, status log); workspace scope, 30-day expiry (migration 0081). Accepted at the gateway on listed prefixes only, as an organisation principal with no user and no role (`packages/auth/src/api-key-auth.ts`) | |
| Secrets and key management | Self-hosted secrets manager, or cloud KMS in a Namibian or South African region | Separate custody for audit keys |
| Namibian hosting | Local data-centre and cloud-region offers | Quote needed (cut-over gate) |

Owner decisions needed: synthetic-data route beyond rules, and which hosting quote to pursue.

### Research notes (2026-10-13)

**Notebook runtime.** Jupyter Docker Stacks publish to quay.io only (Docker Hub copies are stale). Pin a dated tag from before today's UTC date or a 12-character commit SHA. Images are signed with cosign keyless signing; verify with cosign v3+ against jupyter/docker-stacks. Default user is jovyan (uid 1000). Still to do on a working Docker host: read the digest with `docker buildx imagetools inspect`, then add a `NOTEBOOK` environment type beside code-server.

**Network-level egress.** Docker's DOCKER-USER chain runs before Docker's own rules and survives restarts — outbound drop for the workspace-compute bridge belongs there, scoped with `-i <bridge> ! -o <bridge>`, ESTABLISHED,RELATED accept first, and accept for the egress-proxy address only. Bridge gateway modes: `nat` (default), `routed`, `isolated`. Dual-homed proxy (one internal and one normal network) is the usual pattern. Allow-listing by IP is weak for hostnames; keep names at the proxy.

**G-059 status (2026-11-10; network isolation built 2026-12-06, see Workspace access and isolation below).** Threat model and prepare-only adversarial harness: `scripts/workspace-egress-adversarial-harness.mjs` (`npm run prepare:workspace-egress`). Unit controls in `compute-spec.test.ts` (loopback bind, CapDrop ALL, no docker.sock, memory/pid caps). **Planned until tested:** per-workspace network isolation and in-container raw-socket / DNS / cross-workspace probes. DEC-28 defers network implementation until after CRAN hand-over on 2026-11-12; hand-over was **not** confirmed in this pass (date alone is not proof). Runtime mode requires `CRAN_HANDOVER_CONFIRMED=1`, `CRAN_HANDOVER_EVIDENCE`, and `WORKSPACE_EGRESS_ADVERSARIAL=1`.

**Workspace access and isolation (2026-12-06).** Each workspace runs its editor (code-server with ttyd) and, when it starts, JupyterLab, on its own Docker network `ws-net-<workspace id>`, created by `apps/workspace-service/src/compute.ts` as an `--internal` bridge with one /28 from `WORKSPACE_SUBNET_POOL` (default `10.213.0.0/16`, 4,096 workspaces per host). An internal network has no gateway: nothing inside reaches the host, the internet, another workspace or a platform service, and no port is published. Two dual-homed containers join each workspace network, the documented Docker pattern for an internal network behind a proxy:
- **The egress proxy is the only way out.** Containers get `HTTP_PROXY` with the user `<workspace id>.<org id>` and an HMAC secret derived from `WORKSPACE_SECRET_KEY` (`workspaceSecret`, `packages/auth/src/egress-policy.ts`); `proxyIdentity` verifies it, so `egress_decision_log` records the real workspace and org, and an unverified attempt is logged against the platform operator with no workspace. The allow-list names `api-gateway:3000` (migration 0232), the host a workspace is told in `SANDBOX_API_URL`.
- **`workspace-ingress-service` is the only way in.** Coder's pattern: each app has its own host, `<workspace id>--<app>.<app domain>` (one label, so one wildcard DNS name and certificate cover it), so workspace code never shares an origin with the console. The console calls `POST /workspaces/:id/app-session`, which returns a one-time ticket (60 s, HMAC-signed claims of user, org, workspace and app, `packages/auth/src/workspace-app-auth.ts`). The ingress spends the ticket once and sets a host-only `HttpOnly` cookie, `Secure; SameSite=None; Partitioned` over https so it works inside the console iframe (CHIPS: Chrome 114+, Firefox 141+, Safari 26.2+), `SameSite=Lax` over local http. Every request and WebSocket upgrade is checked against the cookie, the workspace's org and status (READY only, looked up from workspace-service and cached 5 s), then proxied by container name with the app's own credential added: ttyd takes HTTP Basic (`--credential`, `--check-origin`), Jupyter takes `Authorization: token`. The browser never holds either. code-server runs `--auth none`, which its documentation reserves for a deployment where a proxy authenticates. The ingress keeps the Host header (code-server and Jupyter compare Origin with Host for WebSockets), removes `X-Frame-Options` and sets `frame-ancestors` to the console origins (Jupyter's own default is `'none'`).
- **Status follows the app.** The editor has a Docker healthcheck on `/healthz`; workspace-service moves PROVISIONING to READY in one transaction with its status log row only when it passes.
- **The workspace key.** At provision identity-service (the sole writer of `api_keys`) issues a key scoped to the workspace, passed in as `SANDBOX_API_KEY`; reset replaces it and destroy revokes it (`POST /internal/workspace-keys`, `/internal/workspace-keys/revoke`, service token only).

The console session cookie is `__Host-bsb_session` over https (`apps/web/lib/session-server.ts`): a `__Host-` cookie is Secure, Path=/ and host-only, so a workspace app host can never set or replace it, and over https only that name is read. Plain local http keeps `bsb_session`. The production app domain is open (G-084). workspace-service holds the Docker socket and is never on a workspace network. Every compose port except the gateway (3000) and the console (3100) is bound to `127.0.0.1`. Every backend service in compose carries `SANDBOX_SERVICE_TOKEN`; before this change 37 did not, so their internal calls were refused. The Docker client has a 30 s idle-socket timeout, so a hung engine fails a request instead of hanging it. No `WORKSPACE_SECRET_KEY`, no workspace start, no proxy login and no ingress session. Checks: `compute.test.ts` and `compute-spec.test.ts` 26/26 (internal network, both proxies attached, nothing published, healthcheck, routes, credentials shared with the ingress), `ingress.test.ts` 9/9 over real HTTP and WebSocket sockets (ticket single use, wrong app or workspace, expiry, open-redirect, credential injection, cookie stripping, framing, suspended workspace, upgrade), `workspace-apps.test.ts` 6/6 with identity-service and workspace-service against the dev database (key issue and revoke, routes, app-session rules, cross-org refusal), `egress.test.ts` 5/5 (a verified workspace is ALLOWED to `api-gateway:3000`, a spoofed one is refused), `guard:workspace-compute` 7 mutations caught. Not proven until a Docker engine runs: `npm run check:workspace-network` (six assertions on internal networks) and the in-container probes (`npm run probe:workspace-egress`).

**Workspace lifecycle speed (2026-12-06).** Teardown removed each container in turn after `stop()`, which waits up to 10 s per container. It now force-removes all of a workspace's containers at once. Pause stops them in parallel with a 1 s grace period. Provision starts the IDE and the notebook at the same time, checks each image once per process (re-checked when the daemon lost it) and pulls the images in the background at boot. Measured in the daemon model of `compute.test.ts` (scaled daemon latencies, not a real engine): teardown 21.1 s to 0.45 s (47x), pause 20.5 s to 2.3 s before the 1 s grace change, provision 2.4 s to 1.3 s, dataset reset (teardown plus provision) about 23.5 s to 1.8 s. A test fails if teardown is less than 10x faster than the old sequence.

**Docker runtime and VMs.** Docker does not create virtual machines. Its default runtime, runc, starts containers that share the host kernel, isolated by namespaces, cgroups, seccomp and dropped capabilities. A VM boundary needs a VM-backed OCI runtime registered in the daemon: Kata Containers (`kata-runtime`, one guest kernel per container) or gVisor (`runsc`, a user-space kernel). `WORKSPACE_DOCKER_RUNTIME` passes that runtime name to every workspace container (`HostConfig.Runtime`); empty keeps runc. On Kubernetes the same boundary is the `kata` RuntimeClass in `k8s/runtime-class.yaml`. Neither runtime is installed or measured today (G-083).

**Connection-mode enforcement.** Sole runtime authority: `packages/auth/src/connection-mode.ts`. Simulation only. Database `type_definition` rows cannot enable partner_test or authorised_live. Catalogue consistency helpers detect metadata drift without activating modes. Release gate: connection-mode tests must pass; never weaken refusal for a green build.

**Namibian hosting.** Public sources name Paratus Armada (Windhoek / Brakwater) and Telecom Namibia colocation. No hyperscale cloud region in Namibia; Cloudflare has an edge point in Windhoek. Operating status and quotes must come from the providers.

## 8. Service and trust boundaries

Unbundle, one-writer, and the per-service ownership table: `docs/ARCHITECTURE.md` (standing boundary rules + §6). This file keeps the security overlays: default-deny workspace egress (§3), named-person regulator decisions with MFA (§2), and exit-as-evidence only (§1).

## 9. identity-service route classification (G-021)

Every identity-service route, what it touches, who may call it, and the test that proves it.
Source of the route list: `db/api/route-inventory.json`. Tests: `apps/identity-service/src/auth-flows.test.ts`
(23 tests, run by `npm test -w @buffrsandbox/identity-service`). Public routes are listed with reasons in
`docs/API.md §8`; `guard:openapi-coverage` fails on any route with no authentication that is not listed there.

Actor classes: **public health**, **credential exchange** (the secret in the request is the credential),
**authenticated self-service** (any verified session), **organisation administrator** (OWNER or ADMIN member of the
organisation in `x-org-id`), **platform operator** (user role PLATFORM_ADMIN), **service account** (shared
`SANDBOX_SERVICE_TOKEN`), **break-glass only** (platform operator with an approved, unexpired grant for that tenant).
"Fresh MFA" means MFA verified inside the step-up window (`mfa_policy` / `STEP_UP_WINDOW_MINUTES`, 15 minutes).
A session for a privileged role (PLATFORM_ADMIN, HOST_OPS, REGULATOR) that has not verified MFA is refused by every
route below except `/me`, `/mfa/enroll` and `/mfa/verify`.

| Method | Route | Data class | Mutation? | Required actor | Required role or scope | Tenant required? | Public? | Evidence |
|---|---|---|---|---|---|---|---|---|
| GET | /health | None | No | Anyone | None | No | Yes, health probe | `public health is open` |
| POST | /sessions | Credentials, session token | Creates a session | Credential exchange | Valid email and password. Unknown account and wrong password both return 401 after equal work. | No | Yes, by design | `public health is open and credential exchange needs valid credentials`, `a disabled account loses access` |
| GET | /sessions/verify | User id, email, role, memberships | No | Credential exchange (the bearer token) | Valid unexpired session. A privileged role without verified MFA returns `mfa_required`. | No | Yes, by design | `a pending session is refused on platform, regulator...` |
| POST | /sessions/revoke | None | Ends the caller's own session | Credential exchange (the bearer token) | Valid session | No | Yes, by design | `signing out ends the session` |
| POST | /users | Personal data (email, name) | Creates a user | Public registration, or platform operator for any other role | Anonymous: role is always INNOVATOR_USER. Any other role: PLATFORM_ADMIN with fresh MFA and a role from `user_role`. Password minimum 12 characters. | No | Yes (registration only) | `registration creates innovators only, and a role grant needs a platform admin` |
| GET | /me | Own profile, memberships, MFA state | No | Authenticated self-service | Any verified session, including MFA-pending | No (returns the caller's own) | No | `the enrolment session reaches only the MFA routes`, `authenticated self-service routes refuse a caller with no session` |
| POST | /mfa/enroll | TOTP secret (encrypted at rest, shown once) | Creates a PENDING factor and a status log row | Authenticated self-service | Verified Bearer session (header identity refused). Refuses a second enrolment while a factor is ACTIVE. | No | No | `the enrolment session reaches only the MFA routes` |
| POST | /mfa/verify | MFA state | Activates the factor on first use, records the verification on the session, counts failures | Authenticated self-service | Verified Bearer session. Replayed codes refused. Five failures lock the factor for 15 minutes (429). | No | No | `a correct code activates the factor...`, `a used code cannot be replayed`, `repeated wrong codes lock the factor` |
| GET | /orgs | Organisation names, types | No | Authenticated self-service | Platform operator sees all organisations. Anyone else sees the organisations they belong to. | Yes (membership) | No | `organisation lists and details are scoped to membership` |
| GET | /orgs/:id | Members and their emails; nested `innovator_profile` when present | No | Organisation member, or platform operator | Member of the organisation, or PLATFORM_ADMIN for the operator organisation, or PLATFORM_ADMIN with an active break-glass grant | Yes | No | `organisation lists and details are scoped to membership` |
| GET | /orgs/:orgId/innovator-profile | Legal-form profile | No | Organisation member, or platform admin | Member of the organisation, or PLATFORM_ADMIN | Yes | No | `organisation lists and details are scoped to membership` |
| PUT | /orgs/:orgId/innovator-profile | Legal-form profile | Upserts profile and status log | Organisation owner, or platform admin | OWNER of the organisation, or PLATFORM_ADMIN. `REGISTERED_COMPANY` needs a registration number; status becomes ACTIVE | Yes | No | `apps/identity-service/src/innovator-profile.test.ts` |
| POST | /orgs | Organisation record | Creates an organisation and its status log row | Platform operator | PLATFORM_ADMIN with fresh MFA | No | No | `platform operator routes need the platform admin role and fresh MFA` |
| GET | /orgs/:id/export | Members, API key metadata, status history | Writes an export artifact row | Break-glass only | PLATFORM_ADMIN with fresh MFA and an approved, unexpired grant for that tenant (the operator organisation itself is exempt) | Yes | No | `another tenant's records need an approved break-glass grant` |
| POST | /break-glass | Reason text | Creates a grant request and status log row | Platform operator | PLATFORM_ADMIN with fresh MFA | Yes (target organisation must exist) | No | `a break-glass request is recorded for a platform admin with fresh MFA...` |
| GET | /break-glass | Grant records | No | Organisation administrator, or platform operator for their own requests | OWNER or ADMIN of the organisation in `x-org-id`. A platform operator sees only grants they requested. | Yes | No | `authenticated self-service routes refuse a caller with no session` |
| POST | /break-glass/:id/:decision | Grant state | Approves, denies or revokes; writes the status log | Organisation administrator (decision), requester (revoke) | Any verified session with fresh MFA, then the break-glass policy (`mayDecide`): the requester never decides their own request, and the decider must hold the tenant role the policy names | Yes | No | `a break-glass request is recorded...cannot be decided by the requester` |
| GET | /break-glass-check | Whether an operator holds access to a tenant | No | Service account | `x-service-token` equal to `SANDBOX_SERVICE_TOKEN`. A human bearer token is refused. | Yes (query) | No | `service-account routes refuse a human bearer token` |
| POST | /api-keys | API key secret (shown once) | Creates a key, status log row, dataset scopes | Organisation administrator | OWNER or ADMIN of the organisation in `x-org-id`. A member or an outsider is refused. | Yes | No | `API keys need an owner or admin of the organisation they belong to` |
| GET | /api-keys | Key metadata (never secrets) | No | Organisation member | Any member of the organisation | Yes | No | `API keys need an owner or admin...` |
| POST | /api-keys/:id/rotate | New key secret (shown once) | Issues a replacement, sets the old key to expire | Organisation administrator | OWNER or ADMIN; the key must belong to that organisation | Yes | No | `API keys need an owner or admin...` |
| POST | /api-keys/:id/revoke | Key state | Revokes the key; writes the status log | Organisation administrator | OWNER or ADMIN; the key must belong to that organisation (another organisation's key returns not found) | Yes | No | `API keys need an owner or admin...` |
| GET | /api-keys/verify | Key identity, scopes | Updates `last_used_at` | Credential exchange (the API key) | Valid, unexpired key within its workspace and dataset scope | No | Yes, by design | covered by `service-account routes refuse a human bearer token` (no key returns `unauthorized`) |

### Rules enforced in code

- No route trusts `x-user-id`, `x-org-id` or `x-member-role` unless `SANDBOX_ALLOW_HEADER_TRUST` is `true` (local demo only).
- The header organisation is accepted only when the verified user belongs to it.
- `POST /mfa/challenge` (a fixed-response stub) was removed and replaced by `/mfa/enroll` and `/mfa/verify`.
- The TOTP secret is encrypted with AES-256-GCM under `MFA_ENCRYPTION_KEY`, which production start-up requires.

### Findings fixed while classifying

| Finding | Before | After |
|---|---|---|
| `POST /users` accepted any `role` from an anonymous caller | Anyone could create a PLATFORM_ADMIN | Anonymous callers always get INNOVATOR_USER |
| `GET /orgs`, `GET /orgs/:id`, `POST /orgs` checked no credentials | Any caller listed organisations, read member emails, created organisations | Membership scoped, platform operator with fresh MFA for creation |
| `GET /me` trusted `x-user-id` | Any caller read any user's memberships | Verified session only |
| `POST /api-keys/:id/revoke` had no organisation check | Any caller revoked another tenant's key | Key must belong to the caller's organisation |
| MFA existed only as a role list and a stub endpoint | No privileged session was ever challenged | Pending session until a TOTP code is verified |

### Not covered here

- Public registration has no email ownership check or rate limit (`POST /users`). Tracked under G-073. `POST /sessions` is throttled per account name since 2026-11-10 (section 2, Authentication).
- Header-trust demo mode (local only) skips MFA and step-up by design.

## 10. Tenant-lookup allowlist

`guard:tenant-lookup` (`scripts/tenant-lookup-scan.mjs`) fails any SQL in `apps/*/src` that reaches a tenant table by primary key alone (`WHERE id = $n` with no `org_id` in the same statement), unless the statement key is listed below with a reason. Key shape: `<file>|<table>|<first 60 chars of the statement>`.

Edit this object when adding an allow-listed cross-tenant read (machine copy under `db/audits/` is generated).

```json tenant-lookup-allowlist
{
  "apps/pki-service/src/main.ts|organizations|SELECT 1 FROM organizations WHERE id = $1 AND metadata->>'re": "CRAN accreditation register is cross-org by statute: accreditations belong to the applicant org, decisions are taken by the CRAN supervisor org (requireCran gate) and the register is public under ETA 2019 s.43(2)",
  "apps/pki-service/src/main.ts|csp_accreditations|SELECT id, org_id, applicant_name, applicant_org_id, accredi": "CRAN accreditation register is cross-org by statute: accreditations belong to the applicant org, decisions are taken by the CRAN supervisor org (requireCran gate) and the register is public under ETA 2019 s.43(2)",
  "apps/pki-service/src/main.ts|csp_accreditations|SELECT applicant_name, applicant_org_id, product_or_service_": "CRAN accreditation register is cross-org by statute: accreditations belong to the applicant org, decisions are taken by the CRAN supervisor org (requireCran gate) and the register is public under ETA 2019 s.43(2)",
  "apps/pki-service/src/main.ts|csp_accreditations|SELECT status FROM csp_accreditations WHERE id = $1 AND dele": "CRAN accreditation register is cross-org by statute: accreditations belong to the applicant org, decisions are taken by the CRAN supervisor org (requireCran gate) and the register is public under ETA 2019 s.43(2)",
  "apps/pki-service/src/main.ts|csp_accreditations|UPDATE csp_accreditations SET status = 'ACCREDITED', certifi": "CRAN accreditation register is cross-org by statute: accreditations belong to the applicant org, decisions are taken by the CRAN supervisor org (requireCran gate) and the register is public under ETA 2019 s.43(2)",
  "apps/pki-service/src/main.ts|csp_accreditations|UPDATE csp_accreditations SET status = 'SUSPENDED_90_DAY', s": "CRAN accreditation register is cross-org by statute: accreditations belong to the applicant org, decisions are taken by the CRAN supervisor org (requireCran gate) and the register is public under ETA 2019 s.43(2)",
  "apps/pki-service/src/main.ts|csp_accreditations|UPDATE csp_accreditations SET status = 'REVOKED', revoked_re": "CRAN accreditation register is cross-org by statute: accreditations belong to the applicant org, decisions are taken by the CRAN supervisor org (requireCran gate) and the register is public under ETA 2019 s.43(2)",
  "apps/pki-service/src/main.ts|csp_accreditations|UPDATE csp_accreditations SET status = 'ACCREDITED', suspend": "CRAN accreditation register is cross-org by statute: accreditations belong to the applicant org, decisions are taken by the CRAN supervisor org (requireCran gate) and the register is public under ETA 2019 s.43(2)",
  "apps/pki-service/src/main.ts|csp_accreditations|UPDATE csp_accreditations SET status = 'EXPIRED', updated_at": "CRAN accreditation register is cross-org by statute: accreditations belong to the applicant org, decisions are taken by the CRAN supervisor org (requireCran gate) and the register is public under ETA 2019 s.43(2)",
  "apps/marketplace-service/src/main.ts|marketplace_listing_invoices|SELECT org_id, status FROM marketplace_listing_invoices WHER": "Invoice settlement is a PLATFORM_ADMIN action across vendor tenants; the route is role-gated and the UPDATE is bound to the invoice's own org_id",
  "apps/marketplace-service/src/main.ts|evaluation_invites|SELECT org_id, listing_id, status FROM evaluation_invites WH": "Evaluation invites are a two-party record: the vendor org accepts or declines and the host org cancels, each statement is bound to that party column (vendor_org_id or host_org_id) from the caller org",
  "apps/marketplace-service/src/main.ts|evaluation_invites|UPDATE evaluation_invites SET status = 'ACCEPTED', workspace": "Evaluation invites are a two-party record: the vendor org accepts or declines and the host org cancels, each statement is bound to that party column (vendor_org_id or host_org_id) from the caller org",
  "apps/marketplace-service/src/main.ts|evaluation_invites|SELECT org_id, status FROM evaluation_invites WHERE id = $1 ": "Evaluation invites are a two-party record: the vendor org accepts or declines and the host org cancels, each statement is bound to that party column (vendor_org_id or host_org_id) from the caller org",
  "apps/marketplace-service/src/main.ts|evaluation_invites|UPDATE evaluation_invites SET status = 'DECLINED', decline_r": "Evaluation invites are a two-party record: the vendor org accepts or declines and the host org cancels, each statement is bound to that party column (vendor_org_id or host_org_id) from the caller org",
  "apps/marketplace-service/src/main.ts|evaluation_invites|SELECT org_id, status, workspace_id FROM evaluation_invites ": "Evaluation invites are a two-party record: the vendor org accepts or declines and the host org cancels, each statement is bound to that party column (vendor_org_id or host_org_id) from the caller org",
  "apps/marketplace-service/src/main.ts|evaluation_invites|UPDATE evaluation_invites SET status = 'CANCELLED', cancel_r": "Evaluation invites are a two-party record: the vendor org accepts or declines and the host org cancels, each statement is bound to that party column (vendor_org_id or host_org_id) from the caller org",
  "apps/identity-service/src/main.ts|access_grants|SELECT org_id, requested_by_user_id, status FROM access_gran": "Break-glass decisions are a PLATFORM_ADMIN action on another org's grant by design; the route is role-gated with MFA, the row org_id is logged and the audit write precedes the change",
  "apps/identity-service/src/main.ts|user_mfa_factors|UPDATE user_mfa_factors SET status = 'REVOKED', updated_at =": "MFA factors belong to a user, not an org: the factor id is read from a user_id-scoped query of the verified caller's own session before this statement runs",
  "apps/identity-service/src/main.ts|user_mfa_factors|UPDATE user_mfa_factors SET failed_attempts = CASE WHEN fail": "MFA factors belong to a user, not an org: the factor id is read from a user_id-scoped query of the verified caller's own session before this statement runs",
  "apps/identity-service/src/main.ts|user_mfa_factors|UPDATE user_mfa_factors SET last_used_step = $2, failed_atte": "MFA factors belong to a user, not an org: the factor id is read from a user_id-scoped query of the verified caller's own session before this statement runs",
  "apps/oidc-service/src/protocol.ts|oauth_clients|SELECT client_id, tpp_name FROM oauth_clients WHERE id = $1 ": "consent-service names the third party on a receipt by client row id over the service boundary; the id comes from a consent the caller already holds",
  "apps/workspace-service/src/main.ts|workspaces|SELECT org_id, status, container_id, notebook_container_id F": "Emergency stop is a PLATFORM_ADMIN safety action across tenants; the route is role-gated and the stop is written to the workspace status log with the actor and reason"
}
```

## 11. Security headers and console CSP (G-057, DEC-28)

APIs (gateway, deck proxy): `securityHeadersMiddleware(options)` sets each header only when the route has not set it. HSTS (`max-age=31536000; includeSubDomains`) is sent only when `req.secure` or `x-forwarded-proto: https`, so local http is unaffected. Set `GATEWAY_TRUST_PROXY_HOPS` behind a proxy.

Console: the Content-Security-Policy is built per request by `apps/web/middleware.ts` from `apps/web/lib/csp.ts` (the other headers stay in `next.config.js`, `poweredByHeader: false`). Every page renders per request, which the owner accepted on 2026-11-10 (G-080), so each response carries a fresh nonce:

```
default-src 'self'; script-src 'self' 'nonce-<per request>' 'strict-dynamic' ('unsafe-eval' in development only);
style-src 'self' 'unsafe-inline'; font-src 'self' data:;
img-src 'self' data: blob:; connect-src 'self' <origin of NEXT_PUBLIC_API_URL> (ws: wss: in development only);
frame-src <WORKSPACE_FRAME_ORIGINS, comma separated https origins; loopback any port in development; 'none' otherwise>;
frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'; report-uri /api/csp-report
```

`script-src` carries no `'unsafe-inline'`; `style-src` keeps it because React renders inline style props. Violations are posted to `/api/csp-report`, which logs one line per report through the logger and stores nothing (body capped at 16 KB, fields allowlisted and cut to 300 characters). `report-uri` is used alone: with `report-to` and `Reporting-Endpoints` as well, Chromium ignores `report-uri` and batches reports for about a minute (probed with headless Chromium 2026-11-10). Proof: `apps/web/lib/csp.test.ts` (5) and `apps/web/live/console-journeys.live.test.ts`, journey 06: a fresh nonce on every response, no `unsafe-inline` in `script-src`, an inline event handler blocked, and the collector's log line received from the browser. Set `NEXT_PUBLIC_API_URL` and `WORKSPACE_FRAME_ORIGINS` for the build. `WORKSPACE_FRAME_ORIGINS` is the single workspace-origin allowlist: `next.config.js` keeps https origins only in production and passes the same list to the browser, `middleware.ts` writes it to `frame-src`, and `apps/web/lib/workspace-origins.ts` checks every workspace launch URL against it (https, no credentials, listed origin; loopback http only in development). An empty list in production frames nothing and every launch URL is refused. Tests: `lib/workspace-origins.test.ts`.

The marketing site sends the same set of headers and a Content-Security-Policy from `apps/marketing/next.config.js` (added and deployed 2026-11-10; every header answered on the live site). Follow-ups, not done, each with an owner: (1) nonce-based `script-src` to drop `'unsafe-inline'`, which needs middleware and dynamic rendering (Frontend); (2) a `report-to` endpoint to collect violations (Security). Keep the marketing header block in the production release gate so it cannot ship missing.

## 12. Console session (DEC-33, 2026-11-10)

The console signs people in with real identity-service sessions. It no longer sends persona headers by default.

- **Where the token lives.** `POST /api/session` on the console's own server calls the identity service, then stores the token in an `httpOnly`, `SameSite=Strict` cookie (`Secure` in production, path `/`, expiring with the session). Browser code never sees the token. The response carries only the user id, role and MFA flags.
- **How calls travel.** Browser calls go to `/api/gateway/<service>/...`. The console server adds `Authorization: Bearer <cookie>` and forwards only `content-type`, `accept`, `x-org-id`, `idempotency-key`, `x-request-id` and the two simulation headers. A browser-supplied `Authorization`, `x-user-id` or `x-member-role` is dropped. The gateway still verifies the session and checks `x-org-id` against the user's memberships.
- **Request origin.** State-changing calls need the `x-console-request: 1` header or the browser's own `Sec-Fetch-Site: same-origin` marker, on top of `SameSite=Strict`.
- **Path rules.** A gateway path is plain segments only: no empty path, no dots-only segment, no encoded separator.
- **MFA.** Privileged roles hold a pending session until a TOTP code is verified. The sign-in gate walks enrolment and verification. A `403 mfa_step_up_required` from a sensitive action opens a fresh-code dialog, then retries once with the same idempotency key.
- **Sign-out** revokes the session upstream and clears the cookie.
- **Demo mode.** Persona headers exist only when the console is built with `NEXT_PUBLIC_DEMO_PERSONAS=true`, for a local synthetic demonstration. Never set it for a shared or production build. Header trust stays off in every service.
- **Deploy settings.** The console server needs `GATEWAY_URL` (falls back to `NEXT_PUBLIC_API_URL`). The gateway limits requests by client address, and every browser request reaches it from the console server. Behind an edge that overwrites `X-Forwarded-For`, set `CONSOLE_TRUST_FORWARDED_FOR=1` on the console and `GATEWAY_TRUST_PROXY_HOPS=1` on the gateway so each person gets their own sign-in limit. Without them, all users share one bucket (10 sign-ins a minute for the whole console), so one person mistyping can lock everyone out. Never set `CONSOLE_TRUST_FORWARDED_FOR` without an edge, because a browser can then choose its own address.
- **Evidence.** `apps/web/live/console-session.live.test.ts` (`npm run test:live` in `apps/web`): 7 of 7 on 2026-11-10 against the real identity, audit and gateway services. Unit tests for the path, origin, cookie and header rules are in `lib/session-server.test.ts`.
- **Limits.** Cookie scope and `Secure` behave as configured only over HTTPS in production. Organisation switching is covered lightly in journeys; more A dispositions on remaining B/C routes remain under G-071.

## 12a. Vulnerability reporting and threat intelligence (VM-5, VM-7)

**Quarterly report to the owner (VM-5).** Written each quarter from `npm audit`, the dependency pin and cool-down rules in section 6, the open security findings in `docs/GAPS.md` and the incident register, then sent to the owner (the senior manager for this platform) and recorded here with its date. The next report is due 2027-02-10.

| Report date | Distribution | Dependency findings | Exceptions in force | Open security gaps | Incidents in the quarter |
|---|---|---|---|---|---|
| 2026-11-10 | Owner (platform owner of record) | `npm audit`: 2 high, 0 critical, 0 moderate, 0 low; both through `@nestjs/platform-express` pinning `multer` 2.4.0 (denial of service through a pending asynchronous file filter) | DEC-28 for those two advisories, approved 2026-11-10, ends when `@nestjs/platform-express` pins `multer` 2.5.0 or later; checked monthly | G-053, G-054, G-059, G-061, G-068, G-073, G-075 | None recorded in `governance-service` |

No external penetration test has been done (release gate B needs one on the release candidate). The report does not claim an assessment, a certification or a clean result: it records what was run and found.

**Threat intelligence procedure (VM-7), in force from 2026-11-10.**

1. Each month the owner of record reads the advisories for the stack in section 6 (Node.js, Next.js, NestJS, Postgres, the base images and the pinned packages) from their publishers and from NAM-CSIRT bulletins when the contact exists (G-073).
2. An advisory that touches a package or image in use is entered as an incident of type VULNERABLE in `governance-service` with its severity level and the clocks that apply, so it has a timeline and an owner.
3. A fix follows the pin and cool-down rules: a fixed version is adopted when it is at least 7 days old, or earlier only by a written owner decision (as DEC-23 did for Next.js).
4. The result, adopted or deferred with the reason, is written to the vulnerability line of section 6 and to the next quarterly report.
5. Nothing here sends a report to an authority on its own: a notice to NAM-CSIRT or the Bank of Namibia is made by a named person and recorded as an event on the incident.

## 13. Customer agreements and customer portals (standard section 27, SHOULD)

Requirement ids CT-1 to CT-11 (agreements) and PT-1 to PT-6 (actions a portal triggers) are adopted by reference to `buffr-ai/BUFFR_SECURITY_STANDARD.md`. They stay SHOULD until the first customer signs an order form (G-072).

- **Before any order form:** counsel reviews the master terms, the security schedule, the data processing terms, the liability figures (which are also recorded in the risk register) and the exit clause. Exit includes the decision history of every RegLens finding, because that history is the customer's evidence, and an exit test on staging with synthetic data.
- **Assurance wording:** a customer-facing statement names the report type, criteria, period and boundary, or says that no report exists (CT-9, AS-11). Buffr holds no SOC 2 report or ISO 27001 certificate and makes no claim of either.
- **Actions the platform triggers:** workspace reset and emergency stop, marketplace invoice settlement, regulator decisions and evidence pack approval are record-to-action routes. They are checked against PT-1 (status registry, one effect), PT-2 (step-up), PT-4 (a kill switch the customer can see) and PT-5 (tenant and role on every request) route by route. That assessment has not been done: until it is, no route is described as meeting PT-1 to PT-6 (G-072).


## 14. Health data simulator threat model (G-102)

Scope: the health-data-service (port 3062), health-provider-service (port 3066) and postal-network-service (port 3067). Synthetic data only; no real health or postal data is stored or processed. Every response is labelled `simulation: true`.

Assets: synthetic patient identifiers, observations, conditions, medications, allergies, encounters, diagnostics, claims, FHIR resources, terminology. Platform MPI is shared across organisations; requester org is logged on every access (G-089, G-096).

Trust boundaries: (1) external caller to gateway; (2) gateway to service; (3) service to database; (4) service to consent-service over HTTP; (5) service to health-provider-service. All money and identity paths go through the canonical services; health does not hold its own consent store (DEC-37).

Threats and mitigations:
- Unauthenticated access: every route requires `x-session-id` or a platform service token; verified by `registry.test.ts` refusal cases and `guard:tenant-lookup`.
- Cross-tenant read: every operational table carries `org_id`; lookups by id also name `org_id` (guard:tenant-lookup passes). Patient register is platform-owned by design; requester org is recorded in `health_access_audit`.
- Consent bypass: consent is owned by consent-service; health caches a `consent_service_record_id` and delegates create/grant/revoke/decision over HTTP. Break-glass requires a reason and writes an immutable `health_break_glass_events` row (no `deleted_at`).
- Privilege escalation: role checks use `x-member-role`; break-glass and research access are gated to platform roles.
- Data exfiltration via FHIR export: FHIR read/search is scoped to a patient and logged; no bulk export endpoint exists beyond paginated search.
- Injection: parameterised queries only; no `sql.raw` on user input (guard:sql-raw where applicable).
- Audit tampering: status logs and break-glass events are append-only with no `updated_at`/`deleted_at` (target verify passes for health tables).
- Supply chain: npm audit tracked in section 6; health services inherit the same base image and pins.

Residual and open items (not yet evidenced): external penetration test on the release candidate (release gate B), consent adapter contract tests, threat-model review by a named owner, and pen-test evidence filed under `docs/`. Civil Registration and Identification Act 13 of 2024 is not yet in force; identity verification stays synthetic until commencement.

## Merged sources (2026-12-20)

The following superseded files were merged into this document. Their content lives here; the originals remain as `status: superseded` for traceability until deletion is approved.

- `PRIVILEGED_ACCESS_MATRIX.md`
- `DELETION_ACTION_STUBS.md`


---

## Merged from `PRIVILEGED_ACCESS_MATRIX.md` (2026-12-20)

# Privileged access matrix (G-073, control GV-16)

Owner: Product lead (G-073). Review cadence: quarterly, or on any role/permission change.
Source of truth: role gates in `apps/*/src` (`requirePlatformAdmin`, `roleViolation`, `roleStepUpGate`) and `db/api/route-inventory.json`.

A privileged operation is one that changes platform state beyond a single tenant's own records, or reads another tenant's data. Each row names the gate that enforces it and whether step-up authentication is required (see `docs/SECURITY.md` §2.7 and `roleStepUpGate` in `packages/db`).

## 1. Platform-admin gates (`requirePlatformAdmin`)

| Service | File | Gate | Step-up | Privileged operations gated | Review date |
|---|---|---|---|---|---|
| consent-service | `src/scope-texts.ts` | `requirePlatformAdmin(role)` | yes (MFA) | consent scope text authoring/publish | (blank) |
| identity-service | `src/main.ts` | `requirePlatformAdmin(who.role)` | yes (MFA) | org/user/role/grant/break-glass administration | (blank) |
| key-management-service | `src/main.ts` | `requirePlatformAdmin(role)` | yes (MFA) | key material and rotation administration | (blank) |
| marketplace-service | `src/main.ts` | `requirePlatformAdmin(memberRole)` | yes (MFA) | marketplace listing/approval administration | (blank) |
| oidc-service | `src/clients-api.ts` | `requirePlatformAdmin(role)` | yes (MFA) | OAuth client registration and secret rotation | (blank) |
| sandbox-lifecycle-service | `src/main.ts` | `requirePlatformAdmin(memberRole)` | yes (MFA) | application stage transitions and instrument references | (blank) |
| workspace-service | `src/main.ts` | `requirePlatformAdmin(memberRole)` | yes (MFA) | workspace provisioning, quota and compute administration | (blank) |

## 2. Service-token gates (write audit/audit-trail, no human caller)

Routes classified `service token (handler)` in `db/api/route-inventory.json` (22 routes) are callable only with `SANDBOX_SERVICE_TOKEN`. They are not privileged-user access; they are service-to-service writes (audit events, evidence). Review: confirm each caller holds a scoped token and is listed in the vendor/connection register (`governance-service` vendors).

## 3. Public (documented) routes

27 routes are classified `public (documented)` in `db/api/route-inventory.json` (health probes, discovery, documentation). These are reviewed for accidental over-exposure at each quarterly review.

## 4. Tenant middleware routes

453 routes rely on `createTenantMiddleware` plus in-route checks. Org isolation is enforced by `org_id` on every query; review confirms no route reads across orgs without an explicit platform-admin gate.

## 5. Review record

| Review date | Reviewer | Findings | Next review |
|---|---|---|---|
| (none yet) | — | First review pending | 2026-Q1 |

This matrix is the engineering artifact for G-073 (GV-16). The tabletop and 5-hour NAM-CSIRT drill remain blocked on named participants and a date (G-073 next action).


---

## Merged from `DELETION_ACTION_STUBS.md` (2026-12-20)

# Per-service deletion action stubs (G-073, DL-1 to DL-20)

A disposition task (`governance-service` POST `/disposition-tasks`) records that a named person did the deletion work in the owning service. `governance-service` deletes nothing in another service; completing a task leaves an immutable tombstone (a hash of the subject, never the subject). The deletion itself is performed in the owning service via the action below. Status `stub` means the contract is documented but the endpoint is not yet implemented.

## Contract

Each owning service exposes (or will expose):

- `DELETE /subjects/:subjectType/:subjectId` (tenant middleware + platform admin or the org owner), returning `{ deleted: true, tombstone_ref }` where `tombstone_ref` is the hash the disposition task records.
- The action must be idempotent and must write its own audit event via `audit-service`.

## Service stubs

| # | Service | Subject data held | Target table(s) | Deletion action | Status |
|---|---|---|---|---|---|
| DL-1 | identity-service | users, sessions, orgs, grants | `users`, `sessions`, `organizations`, `access_grants` | `DELETE /subjects/user/:id` (anonymise user, revoke sessions/grants) | stub |
| DL-2 | synthetic-data-service | synthetic parties, accounts, transactions | `synthetic_parties`, `synthetic_accounts`, `synthetic_transactions` | `DELETE /subjects/party/:id` (soft delete + tombstone) | implemented (2026-12-11) |
| DL-3 | bank-simulator-service | accounts, transactions, balances | `accounts`, `transactions` | `DELETE /subjects/account/:id` | stub |
| DL-4 | ledger-service | ledger entries | `ledger_entries` | `DELETE /subjects/ledger/:id` (reversal entry, never edit) | stub |
| DL-5 | emoney-service | wallets, transfers | `wallets`, `transfers` | `DELETE /subjects/wallet/:id` | stub |
| DL-6 | card-service | cards, authorizations | `cards`, `card_authorizations` | `DELETE /subjects/card/:id` | stub |
| DL-7 | dispute-service | dispute cases | `dispute_cases` | `DELETE /subjects/dispute/:id` | stub |
| DL-8 | risk-service | risk alerts, cases | `risk_alerts`, `risk_cases` | `DELETE /subjects/risk/:id` | stub |
| DL-9 | consent-service | consents, scope grants | `consents`, `consent_scopes` | `DELETE /subjects/consent/:id` | stub |
| DL-10 | digital-id-service | digital identities | `digital_identities` | `DELETE /subjects/digital-id/:id` | stub |
| DL-11 | workspace-service | workspaces, compute | `workspaces`, `workspace_apps` | `DELETE /subjects/workspace/:id` | stub |
| DL-12 | marketplace-service | listings, orders | `marketplace_listings`, `marketplace_orders` | `DELETE /subjects/listing/:id` | stub |
| DL-13 | financial-intelligence-service | FI records | `fi_*` tables | `DELETE /subjects/fi/:id` | stub |
| DL-14 | regulator-workflow-service | applications, decisions | `applications`, `decisions` | `DELETE /subjects/application/:id` (regulator-owned; never auto) | stub |
| DL-15 | sandbox-lifecycle-service | lifecycle records | `lifecycle_*` | `DELETE /subjects/lifecycle/:id` | stub |
| DL-16 | audit-service | audit events (read-only trail) | `audit_events` | no deletion (append-only); subject deletion recorded as a tombstone reference only | n/a |
| DL-17 | observation-deck-service | deck views | `observation_views` | `DELETE /subjects/observation/:id` | stub |
| DL-18 | channel-service | channel records | `channels` | `DELETE /subjects/channel/:id` | stub |
| DL-19 | economics-service | economic records | `economics_*` | `DELETE /subjects/economics/:id` | stub |
| DL-20 | infrastructure-service | infrastructure records | `infrastructure_*` | `DELETE /subjects/infrastructure/:id` | stub |

Services not listed (atm, qr, namclear, niss, ips, sadc-rtgs, nps-roadmap, policy, pki, certificate, esignature, tokenisation, distributed-ledger, ml-sandbox, e-invoicing, customs, tax-administration, namclear) hold no subject PII beyond transactional records and follow the same contract on demand; add a row when a subject type is introduced.

## Verification

- `governance-service` exposes `GET /deletion-actions` returning this list (implemented).
- Each stub is closed only when the owning service ships the endpoint and a test, recorded here with a date.
