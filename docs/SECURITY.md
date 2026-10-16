---
status: canonical
owner: Security owner
last_reviewed: 2026-10-14
supersedes: 
superseded_by:
---

# SECURITY

How the Buffr Security Standard applies to Buffr Sandbox. The binding standard is `buffr-ai/BUFFR_SECURITY_STANDARD.md` (revision 3) with `buffr-ai/BUFFR_SOC2_PROGRAMME.md`; this file states what is built here, what is not, and the gates. Vulnerability reporting: root `SECURITY.md`. Supply-chain detail: `docs/security-setup.md`.

## 1. Claim language

State only what evidence supports. "Implemented" means a passing check exists and is cited in the gap register. Never write "certified", "compliant", "approved" or "audited" without the instrument and date. The platform issues no licence and takes no regulator decision; exit evidence is not a licence. All data is synthetic (standard EN-6); no real personal data enters any environment.

## 2. Control families (standard section in brackets)

| Family | Buffr Sandbox application | State (2026-10-16) | Evidence |
|---|---|---|---|
| Authentication [4.1-4.3] | Opaque hashed session tokens, TOTP MFA, step-up for regulator decisions, API keys with expiry policy | MFA and decision gate built (commit fe04f31); rejection test still open | G-017 OPEN, `packages/auth` |
| Third party access (OAuth and OpenID Connect) [4.1, 4.4, 10] | `oidc-service`: client authentication on every client endpoint (secret, signed assertion or certificate thumbprint), pushed requests with S256 PKCE only, exact redirect match, single-use codes whose replay revokes the grant, 15-minute access tokens and rotating refresh tokens (a replayed token revokes the family, every access token and the consent), tokens, codes and registration tokens stored only as SHA-256 hashes, ES256 ID tokens signed with a key held encrypted by key management, certificate-bound tokens when the TLS terminator sets `x-client-cert` and `OIDC_TRUST_CLIENT_CERT_HEADER=1`. Consent changes are audited before they happen; the customer approves with a session and strong authentication, and receives a signed receipt (key-management HMAC, purpose `CONSENT_RECEIPT`) | Built, 20 integration tests (`apps/oidc-service/src/oidc.test.ts`); shortcut: client assertion `jti` replay memory is per instance | G-033 |
| Authorisation and tenancy [4.4] | `org_id` on every operational table and query; role gates; per-route classification | Built; 698 of 698 route refusals; `guard:tenant-lookup` fails any id-only tenant lookup that is not allow-listed with a reason (`docs/security/tenant-lookup-allowlist.json`) and any bare service-to-service `fetch`; accreditation decisions need a named CRAN user | G-007, G-015, G-021 |
| Header trust, CORS, boot [4.9] | Header trust only if `SANDBOX_ALLOW_HEADER_TRUST` is exactly `true`; `enforceBootGuard` in 46 services refuses insecure production boot (header trust, wildcard CORS, missing DB URL or `sslmode`, missing secrets) | Closed | G-006, G-016 |
| Audit [4.5] | Append-only `audit_events` with signature chain; writes need `SANDBOX_SERVICE_TOKEN`; reads need a tenant session | Closed: writes need the service token and a failed audit write fails the action (`packages/audit`) | G-019, G-031 |
| Encryption and keys [4.6] | `key-management-service` wraps data keys and logs every use; TLS database URL required in production | Built | `managed_key*` tables |
| Secrets [4.7] | No secret in code; `.env.local` gitignored; pattern scan in CI | Pattern and entropy scans clean (`scripts/entropy-scan.mjs`, run by `guard:secrets`) | G-028 |
| Abuse controls [4.8] | Gateway rate limits by route class (sign-in and token routes 10 a minute per client address, writes 120, reads 600), 429 with `Retry-After`; request ids on every call; timeouts, bounded retries of reads and a circuit breaker between services; statement timeout and pool limits; token-gated `/metrics` | Built 2026-10-16. The limit is per gateway instance, and behind a proxy `GATEWAY_TRUST_PROXY_HOPS` must be set so the real client address is used | `packages/auth/src/resilience.test.ts`, `docs/OPERATIONS.md` 5.1 |
| Money paths [4.10] | NUMERIC(15,2) with currency, double-entry ledger, reversal rows, reconciliation | Built in ledger and rails; target checks in DATABASE.md | DATABASE.md |
| Delivery [4.11-4.12] | Exact pins, committed lockfile, 7-day cool-down, `ignore-scripts`, IOC hook, `guard:security` | Built | `docs/security-setup.md` |
| Incident response [5], recovery [6] | Runbook and restore drill | Not written | G-013 |
| Privacy and deletion [7, 8] | Data requests, disposition tasks, tombstones (target tables) | Designed, unsigned | DATABASE.md section 13 |
| Vendors [9] | `vendor_register_entries` (processors and suppliers) | Designed, unsigned | G-024 |
| Evidence and signatures [10] | `evidence_items` with content hash; simulated e-signatures | Designed | DATABASE.md |
| Schema rules that carry security [11] | 25 conformance views, immutable logs, no triggers | Current 4 findings, target 0 | DATABASE.md section 5 |
| AI controls [12, 17] | RegLens findings never publish without a named human approver with fresh MFA; citations are grounded in corpus chunks; machine verification only where a requirement is machine-verifiable | Lifecycle built (0094); target tables unsigned | G-008, `conformance_unapproved_reglens_publications` |
| API design [18] | See `docs/API.md` | Partial | G-003 |

## 3. Workspace and egress

Innovator workspaces are isolated containers; outbound traffic goes through `egress-proxy-service` with a default-deny allow-list and a logged decision per request (`egress_decision_log`). Break-glass access is a time-bound `access_grants` row (type BREAK_GLASS) with a stated reason and a decision by a second person.

## 4. Security gates (run before merge)

`npm run ci:static` (schema audit, licence guard, NAMPOST boundary, naming, `guard:security`, copy guard, migration check, OpenAPI coverage, secret scan, table-map check, duplication, dead code), `npm run test`, `npm run sweep:routes`, and for schema changes `npm run db:target:verify`. A gate is never weakened to pass; a failure past retry is reported with the spec value against the actual value.

## 5. Statement of applicability

Not yet written (G-013). It will list each control of the standard as applicable, implemented, planned or excluded with the evidence link, and is owned by the Governance owner (`docs/GOVERNANCE.md`).
