#!/usr/bin/env bash
# N94 — org spoof probe against gateway (when running).
# With Bearer session: client x-org-id not in memberships must not win.
# Without Bearer + SANDBOX_ALLOW_HEADER_TRUST=true: header trust remains (A7 window).
set -euo pipefail

GW="${GATEWAY_URL:-http://127.0.0.1:3000}"
ORG_A="a0000000-0000-4000-8000-000000000001"
ORG_SPOOF="ffffffff-ffff-4fff-8fff-ffffffffffff"

echo "== N94 org-spoof probe via ${GW} =="

if ! curl -sf "${GW}/health" >/dev/null 2>&1; then
  echo "skip: gateway not running"
  exit 0
fi

# Unauthenticated: header trust still works in default sandbox (documented risk)
code=$(curl -s -o /tmp/n94_hdr.json -w "%{http_code}" \
  "${GW}/economics/standards" -H "x-org-id: ${ORG_A}" || true)
echo "header-trust GET /economics/standards -> HTTP ${code}"

# Spoof org without bearer: economics may fall back / use spoof depending on service
# Gateway forwards client org when no session (allowHeaderTrust).
code2=$(curl -s -o /tmp/n94_spoof.json -w "%{http_code}" \
  "${GW}/economics/health" -H "x-org-id: ${ORG_SPOOF}" || true)
echo "spoof-org health (no bearer) -> HTTP ${code2} (expected ok under header-trust window)"

echo "N94 note: spoof of money *data* requires Bearer membership bind (gateway) or"
echo "  SANDBOX_ALLOW_HEADER_TRUST=false. See docs/open-questions.md A7/N94."
echo "n94-org-spoof-smoke finished"
