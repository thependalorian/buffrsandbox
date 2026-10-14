#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
echo "== migration check =="
npm run migrate:check -w @buffrsandbox/db

echo "== schema audit (static) =="
bash "$ROOT/scripts/schema-audit.sh"

echo "== service health (local) =="
fail=0
for port in 3000 3001 3002 3003 3004 3005 3006 3007 3008 3009 3010 3012 3013 3023 3026 3027 3029 3030 3033 3034 3035 3036 3037 3038 3041 3042 3043 3047 3048; do
  if curl -sf "http://127.0.0.1:${port}/health" >/dev/null 2>&1; then
    echo "ok  :${port}"
  else
    echo "skip/fail :${port} (service not running)"
    fail=$((fail+1))
  fi
done

echo "== economics B9 (if :3038 up) =="
if curl -sf "http://127.0.0.1:3038/health" >/dev/null 2>&1; then
  curl -sf "http://127.0.0.1:3038/standards" \
    -H 'x-org-id: a0000000-0000-4000-8000-000000000001' | head -c 500
  echo
  curl -sf -X POST "http://127.0.0.1:3038/fee-checks" \
    -H 'content-type: application/json' \
    -H 'x-org-id: a0000000-0000-4000-8000-000000000001' \
    -d '{"service_code":"INSTANT_P2P","observed_fee":12,"amount_context":500,"persist":true}' | head -c 400
  echo
fi

echo "== N94 org spoof (if gateway up) =="
bash "$ROOT/scripts/n94-org-spoof-smoke.sh" || true

echo "== open banking PKCE path (if gateway up) =="
if curl -sf "http://127.0.0.1:3004/health" >/dev/null 2>&1; then
  curl -sf -X POST "http://127.0.0.1:3004/register" \
    -H 'content-type: application/json' \
    -H 'x-org-id: a0000000-0000-4000-8000-000000000001' \
    -d '{"tpp_name":"Smoke TPP","redirect_uris":["http://localhost/cb"]}' | head -c 400
  echo
fi

echo "== DigiNam PKI smoke (if :3041-3043 up) =="
bash "$ROOT/scripts/diginam-smoke.sh" || true

echo "== DPI journey smoke (if :3047/3048 + DigiNam up) =="
bash "$ROOT/scripts/dpi-journey-smoke.sh" || true

echo "smoke finished (unreachable services counted=${fail})"
