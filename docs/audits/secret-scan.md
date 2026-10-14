---
status: audit
owner: Platform lead
last_reviewed: 2026-10-14
supersedes:
superseded_by: 
---

# Secret scan

Command: `bash scripts/secret-scan.sh` (exit 0 = clean). Run: 2026-10-14T02:35Z at commit 3e218b6 plus working tree.
Tool: the script itself (git, grep -E); gitleaks and trufflehog are not installed on this machine, so this is a pattern scan, not an entropy scan. Install one of them for CI (owner: Security owner).

## Scope

- Worktree: every file from `git ls-files --cached --others --exclude-standard` (tracked and untracked, ignore rules applied).
- History: every added line in `git log --all -p` (13 commits).
- Local env files: presence and ignore status only; values are never read or printed.

## Exclusions

Binary and document files (`*.pdf`, `*.docx`, images), `package-lock.json`, `docs/audits/schema-inventory.json`. Allow-list for matched text: `wrong-password` (a deliberately wrong password in `apps/identity-service/src/auth-flows.test.ts`, the only match on the first run), `localhost`, `127.0.0.1`, the local compose credentials `buffr:buffr@`, `${...}`, `example`, `changeme`, `placeholder`, `process.env`.

## Patterns

Private key headers; AWS access key ids (`AKIA`); GitHub tokens (`ghp_`); Slack tokens (`xox`); `sk-` API keys; Neon tokens (`npg_`); three-part JWTs; PostgreSQL connection URLs with an embedded password; quoted values of 16 or more characters assigned to `password`, `passwd`, `secret`, `api_key` or `token`.

## Result

| Check | Count |
|---|---:|
| Worktree matches | 0 |
| History matches (added lines) | 0 |
| Tracked `.env` or `.env.local` files | 0 |
| `.env` present locally | yes, gitignored |
| `.env.local` present locally | yes, gitignored |

No committed secret appeared in history. The detector was proven on a planted `AKIA...` string before the run.

## Findings and next action

| Finding | Owner | Next action | Gap |
|---|---|---|---|
| Pattern scan only; no entropy scan | Security owner | Add gitleaks to CI (pin version, 7-day cool-down) and run it against history | G-028 |
| `.env.local` holds the dev database URL (by design, gitignored) | Security owner | None; the Neon dev project holds synthetic data only | none |
