---
status: reference
owner: Security owner
last_reviewed: 2026-10-14
supersedes:
superseded_by: 
---

# Security setup (Buffr Sandbox)

Aligned with the workspace **Development Security Setup** brief (`Security_Setup.pdf`).
Canonical habits: exact dependency pins, committed lockfile, `ignore-scripts`, 7-day cool-down
on new npm versions, IOC pre-commit scan, `npm audit` before deploy.

## Repo checks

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

## Buffr Sandbox posture

| Control | Status |
|---|---|
| `package-lock.json` committed | Yes |
| Exact pins in `package.json` (no `^` / `~`) | Enforced by `guard:security` |
| `npm ci` in Docker | Yes — root lockfile + `scripts/docker/sync-service-dockerfiles.sh` |
| Next.js RSC patch floor | `15.5.24` (pinned `15.5.27`) |
| NestJS | `11.2.7` on every service (Express 5). Nest 12 is ESM-only and needs a module migration first |
| `npm audit` (2026-10-12) | 0 critical. 1 high (`postcss` bundled inside Next) and 1 moderate (Next), both waiting on an upstream Next patch |
| Dev/test database | Neon project `buffrsandbox`, synthetic data only, connection string in gitignored `.env.local` |
| Helmet + restricted CORS on gateway | **Gap** — Nest gateway proxy; add helmet + origin allowlist before production |
| Secrets in env only | Yes (`.env` gitignored; see `.env.example`) |
| Pre-commit IOC scanner | `.githooks/pre-commit` |

## Dependency rules

1. Never add `^` or `~` to `package.json`.
2. Wait 7 days after publish before bumping a dependency.
3. Never `npm update` blindly — check changelog and publisher on npmjs.com.
4. If `package-lock.json` changes without an intentional dep change, investigate before commit.

## Deploy gate

Before production deploy:

```bash
npm run guard:security
npm audit --audit-level=high
npm run build
```

Block on critical/high unless explicitly approved and documented.

## Isolated test environment: sourcing shortlist (internal)

Companion to Annex C of `buffr-ai/reglens/reglens/docs/national-sandbox-framework.md`, which stays vendor-neutral because the regulator edition names no product. Names below are candidates from general knowledge. Pricing, Namibian or South African residency, licence terms and release dates are NOT verified. Check each against the Annex C.1 criteria and the 7-day cool-down before adopting anything.

| Need | Candidates to evaluate | Notes |
|---|---|---|
| Synthetic data generation | Rule-based generation (current base route), the Synthetic Data Vault (Business Source License, not open source, so read its LICENSE before use) with its SDMetrics library for novelty checks, commercial tabular synthesis tools | Statistical or model-based routes need an institution agreement and a re-identification test. Every route passes the seed scan. |
| Console and notebooks | JupyterHub, a self-hosted browser IDE, Marimo | Pin libraries. Egress allow-list. No shared storage. |
| Workspace isolation | Container sandboxing with a user-space kernel, microVMs, per-tenant namespaces with network policy | Per-workspace quotas and teardown records. |
| Identity and API keys | Existing identity-service api_keys table (hashed, prefix, status log). Workspace scope, default 30-day expiry and rotation shipped in migration 0081. | |
| Secrets and key management | A self-hosted secrets manager, or a cloud key management service in a Namibian or South African region | Separate custody for audit keys. |
| Namibian hosting | Local data-centre and cloud-region offers | Quote needed. This is the cut-over gate (section 13.1). |

Owner decisions needed: which route for synthetic data beyond rules, and which hosting quote to pursue.

### Research notes for the remaining open items (found 2026-10-13)

Notebook runtime. The Jupyter Docker Stacks publish to quay.io only (Docker Hub copies are stale). Pin a dated tag from before today's UTC date or a 12-character commit SHA. Images are signed with cosign keyless signing, verify with cosign v3 or later against the jupyter/docker-stacks repository. Default user is jovyan (uid 1000). Docs: https://jupyter-docker-stacks.readthedocs.io/en/latest/using/selecting.html. Still to do on a working Docker host: read the digest with `docker buildx imagetools inspect`, then add a `NOTEBOOK` environment type beside code-server.

Network-level egress. Docker's DOCKER-USER chain runs before Docker's own rules and survives Docker restarts, so an outbound drop for the workspace-compute bridge belongs there, scoped with `-i <bridge> ! -o <bridge>`, an ESTABLISHED,RELATED accept first, and an accept for the egress-proxy address only. Docs: https://docs.docker.com/engine/network/firewall-iptables.md. Bridge gateway modes (`com.docker.network.bridge.gateway_mode_ipv4`): `nat` is the default, `routed` keeps firewall rules without NAT, `isolated` needs an `--internal` network and gives the bridge no address. `com.docker.network.bridge.enable_ip_masquerade=false` removes outbound masquerade on a user-defined bridge. Docs: https://docs.docker.com/engine/network/port-publishing/ and https://docs.docker.com/engine/network/drivers/bridge/. A dual-homed proxy (one internal and one normal network, only the proxy publishes) is the usual pattern for reaching services on an internal network. Allow-listing by IP is weak for hostnames, so keep names at the proxy.

Namibian hosting. Public sources name Paratus Armada (carrier-neutral, Windhoek, Brakwater campus, about 240 cabinets, Tier III design target) and Telecom Namibia colocation. No hyperscale cloud region in Namibia turned up, and Cloudflare has an edge point in Windhoek. The Armada details date from 2022 announcements. Operating status and quotes must come from the providers: https://baxtel.com/news/namibia-paratus-launches-data-center-in-windhoek and https://getdeploying.com/datacenters-in-namibia.
