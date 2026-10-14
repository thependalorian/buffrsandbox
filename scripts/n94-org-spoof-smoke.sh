#!/usr/bin/env bash
# N94 — real pass/fail assertion for the org/role spoof path (docs/open-questions.md A7/N94).
#
# Starts economics-service (its middleware-gated /standards route needs no live
# Postgres to prove rejection — the tenant middleware runs and rejects before any
# DB query happens) with SANDBOX_ALLOW_HEADER_TRUST=false, then asserts that a
# request carrying only a spoofed x-org-id/x-member-role header (no valid Bearer
# session) is rejected with 401 — not silently trusted.
#
# Exit code is the real signal: 0 only if the spoof was correctly rejected.
set -euo pipefail

# economics-service's PORT (3038) is hardcoded in its main.ts, not env-driven.
PORT=3038
BASE="http://127.0.0.1:${PORT}"
ORG_SPOOF="ffffffff-ffff-4fff-8fff-ffffffffffff"
LOG="$(mktemp)"
PID=""

cleanup() {
  if [ -n "${PID}" ] && kill -0 "${PID}" 2>/dev/null; then
    kill "${PID}" 2>/dev/null || true
    wait "${PID}" 2>/dev/null || true
  fi
  # npx/tsx may fork a child that outlives the subshell PID above.
  lsof -ti "tcp:${PORT}" 2>/dev/null | xargs -r kill 2>/dev/null || true
  rm -f "${LOG}"
}
trap cleanup EXIT

echo "== N94 org-spoof assertion: SANDBOX_ALLOW_HEADER_TRUST=false =="

(cd apps/economics-service && SANDBOX_ALLOW_HEADER_TRUST=false exec npx tsx src/main.ts) >"${LOG}" 2>&1 &
PID=$!

ready=""
for _ in $(seq 1 30); do
  if curl -sf "${BASE}/health" >/dev/null 2>&1; then
    ready=1
    break
  fi
  sleep 1
done

if [ -z "${ready}" ]; then
  echo "FAIL: economics-service did not become healthy on ${BASE}"
  cat "${LOG}"
  exit 1
fi

code=$(curl -s -o /tmp/n94_spoof_body.json -w "%{http_code}" \
  "${BASE}/standards" \
  -H "x-org-id: ${ORG_SPOOF}" \
  -H "x-member-role: PLATFORM_ADMIN" || true)

echo "spoofed request (no Bearer, header-trust off) -> HTTP ${code}"

if [ "${code}" != "401" ]; then
  echo "FAIL: spoofed x-org-id/x-member-role was NOT rejected (expected 401, got ${code})"
  cat /tmp/n94_spoof_body.json 2>/dev/null || true
  exit 1
fi

echo "PASS: spoof correctly rejected with 401 when SANDBOX_ALLOW_HEADER_TRUST=false"
