#!/usr/bin/env bash
# J73 — fail if nampost_platform secrets/connection strings leak into buffrsandbox.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

fail=0
echo "== nampost boundary guard =="

# Forbidden: env keys or URLs that imply the sibling NamPost production stack
if rg -n --glob '!**/node_modules/**' --glob '!**/dist/**' --glob '!**/docs/**' \
  -e "NAMPOST_PLATFORM" \
  -e "nampost_platform.*(DATABASE_URL|POSTGRES|CONNECTION)" \
  -e "jdbc:.*nampost" \
  -e "postgres://.*nampost_platform" \
  apps packages docker-compose.yml .env.example 2>/dev/null; then
  echo "FAIL: nampost_platform connection/env reference in runtime surface"
  fail=1
else
  echo "ok: no nampost_platform runtime connection strings"
fi

# Docs may mention the sibling as a non-goal; code comments saying "not nampost" are fine.
# Ban importing from sibling path
if rg -n --glob '!**/node_modules/**' --glob '!**/docs/**' \
  -e "from ['\\\"].*nampost_platform" \
  -e "require\\(['\\\"].*nampost_platform" \
  apps packages 2>/dev/null; then
  echo "FAIL: code import of nampost_platform"
  fail=1
else
  echo "ok: no nampost_platform imports"
fi

if [[ "$fail" -ne 0 ]]; then
  echo "nampost-boundary-guard FAILED"
  exit 1
fi
echo "nampost-boundary-guard PASSED"
