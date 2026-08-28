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
| Next.js RSC patch floor | `15.5.24` |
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
