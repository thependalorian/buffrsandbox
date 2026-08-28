#!/usr/bin/env bash
# Buffr Sandbox — supply-chain self-audit (aligned with Security_Setup.pdf).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

fail=0

echo "== security-audit: ignore-scripts (global npm) =="
if command -v npm >/dev/null 2>&1; then
  ignore_scripts="$(npm config get ignore-scripts 2>/dev/null || echo unknown)"
  if [[ "$ignore_scripts" != "true" ]]; then
    echo "WARN: npm config ignore-scripts is '$ignore_scripts' (recommended: true)"
    echo "      Run: npm config set ignore-scripts true"
    fail=1
  else
    echo "ok: ignore-scripts=true"
  fi
else
  echo "WARN: npm not found"
  fail=1
fi

echo "== security-audit: package-lock.json =="
if [[ -f package-lock.json ]]; then
  echo "ok: package-lock.json present"
else
  echo "FAIL: package-lock.json missing"
  fail=1
fi

echo "== security-audit: no ^ or ~ in package.json files =="
if rg -n '"[^"]+": "[\^~]' --glob 'package.json' . >/dev/null 2>&1; then
  echo "FAIL: caret/tilde ranges found:"
  rg -n '"[^"]+": "[\^~]' --glob 'package.json' .
  fail=1
else
  echo "ok: all package.json versions pinned"
fi

echo "== security-audit: .gitignore must not exclude lockfile =="
if rg -n 'package-lock\.json' .gitignore >/dev/null 2>&1; then
  echo "FAIL: package-lock.json is gitignored"
  fail=1
else
  echo "ok: lockfile not gitignored"
fi

echo "== security-audit: Dockerfiles use npm ci with lockfile =="
if rg -l 'RUN npm install' --glob '**/Dockerfile' apps >/dev/null 2>&1; then
  echo "FAIL: Dockerfiles still use npm install:"
  rg -l 'RUN npm install' --glob '**/Dockerfile' apps
  fail=1
else
  echo "ok: service Dockerfiles use npm ci"
fi
if ! rg -q 'package-lock.json' --glob '**/Dockerfile' apps >/dev/null 2>&1; then
  echo "WARN: no Dockerfile copies package-lock.json"
  fail=1
else
  echo "ok: Dockerfiles copy package-lock.json"
fi

echo "== security-audit: Next.js RSC floor (Security_Setup.pdf) =="
next_ver="$(node -p "require('./apps/web/package.json').dependencies.next" 2>/dev/null || echo unknown)"
echo "      web/marketing next@${next_ver}"
case "$next_ver" in
  15.5.*|15.[6-9].*|16.*)
    echo "ok: Next.js at or above RSC patch floor"
    ;;
  *)
    echo "WARN: Next.js below recommended RSC patch floor (>=15.5.16)"
    fail=1
    ;;
esac

echo "== security-audit: npm audit (critical block, high warn) =="
if npm audit --audit-level=critical >/dev/null 2>&1; then
  echo "ok: no critical npm audit findings"
else
  echo "FAIL: critical npm audit findings — block deploy"
  npm audit --audit-level=critical || true
  fail=1
fi
if npm audit --audit-level=high >/dev/null 2>&1; then
  echo "ok: no high npm audit findings"
else
  echo "WARN: high npm audit findings remain (often nested workspace copies; see overrides in root package.json)"
  npm audit --audit-level=high || true
fi

if [[ "$fail" -ne 0 ]]; then
  echo "security-audit FAILED (see WARN/FAIL above)"
  exit 1
fi

echo "security-audit PASSED"
