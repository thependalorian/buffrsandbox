#!/usr/bin/env bash
# G-006 and G-007 — the gateway and the services with published ports reject unauthenticated and forged requests.
#
# Starts buffr-reglens, notification, observation-deck, institution, audit services and the gateway with header
# trust at its default (off) and asserts, per route: no credentials gives 401; a forged
# x-org-id plus x-member-role (no Bearer session) gives 401; /health stays open (200).
# Rejection happens in the tenant middleware before any database query, so no Postgres is needed.
# Exit code 0 only if every assertion holds.
set -uo pipefail
cd "$(dirname "$0")/.."

# name|port|method|path
ROUTES=(
  "buffr-reglens-service|3021|POST|/runs"
  "buffr-reglens-service|3021|GET|/runs"
  "buffr-reglens-service|3021|GET|/runs/00000000-0000-4000-8000-000000000000"
  "buffr-reglens-service|3021|POST|/findings/00000000-0000-4000-8000-000000000000/hitl"
  "buffr-reglens-service|3021|GET|/corpus/instruments"
  "notification-service|3013|POST|/send"
  "notification-service|3013|GET|/notifications"
  "observation-deck-service|3007|GET|/deck"
  "observation-deck-service|3007|GET|/applications"
  "observation-deck-service|3007|GET|/deck/telemetry"
  "observation-deck-service|3007|GET|/deck/nps"
  "observation-deck-service|3007|GET|/deck/leaderboard"
  "observation-deck-service|3007|GET|/applications/00000000-0000-4000-8000-000000000000/breach-status"
  "institution-service|3002|GET|/"
  "institution-service|3002|GET|/rails"
  "institution-service|3002|GET|/FNB"
  "gateway|3098|GET|/ais/accounts"
  "gateway|3098|POST|/pis/payments"
  "audit-service|3012|GET|/events"
  "audit-service|3012|POST|/events"
)
SERVICE_TOKEN="smoke-$(openssl rand -hex 16)"   # generated per run, never committed
ORG_SPOOF="ffffffff-ffff-4fff-8fff-ffffffffffff"
fail=0; total=0
logs=$(mktemp -d)

for svc in buffr-reglens-service notification-service observation-deck-service institution-service audit-service gateway; do
  port=$(printf '%s\n' "${ROUTES[@]}" | grep "^$svc|" | head -1 | cut -d'|' -f2)
  if lsof -ti "tcp:$port" -sTCP:LISTEN >/dev/null 2>&1; then echo "FAIL port $port already in use ($svc)"; exit 1; fi
  (cd "apps/$svc" && env -u SANDBOX_ALLOW_HEADER_TRUST SANDBOX_SERVICE_TOKEN="$SERVICE_TOKEN" PORT="$port" npx tsx src/main.ts >"$logs/$svc.log" 2>&1) &
done

cleanup() { for p in 3021 3013 3007 3002 3012 3098; do lsof -ti "tcp:$p" 2>/dev/null | xargs kill 2>/dev/null; done; rm -rf "$logs"; }
trap cleanup EXIT

for _ in $(seq 1 40); do
  up=0; for p in 3021 3013 3007 3002 3012 3098; do curl -s -o /dev/null "http://127.0.0.1:$p/health" && up=$((up+1)); done
  [ "$up" -eq 6 ] && break; sleep 1
done
[ "$up" -eq 6 ] || { echo "FAIL services did not start"; tail -n 5 "$logs"/*.log; exit 1; }

check() { # label expected actual
  total=$((total+1))
  if [ "$2" = "$3" ]; then echo "ok   $1 -> $3"; else echo "FAIL $1 expected $2 got $3"; fail=$((fail+1)); fi
}

for p in 3021 3013 3007 3002 3012 3098; do
  check "GET :$p/health" 200 "$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:$p/health")"
done
for r in "${ROUTES[@]}"; do
  IFS='|' read -r svc port method path <<<"$r"
  url="http://127.0.0.1:$port$path"
  check "$method $svc$path (no credentials)" 401 "$(curl -s -o /dev/null -w '%{http_code}' -X "$method" -H 'content-type: application/json' -d '{}' "$url")"
  check "$method $svc$path (forged org+role)" 401 "$(curl -s -o /dev/null -w '%{http_code}' -X "$method" -H 'content-type: application/json' -H "x-org-id: $ORG_SPOOF" -H 'x-member-role: PLATFORM_ADMIN' -d '{}' "$url")"
done

# Audit write path: a wrong or missing service token is refused, the right one is accepted.
AUDIT="http://127.0.0.1:3012/events"
BODY='{"event_type":"SMOKE_SERVICE_AUTH","resource_type":"smoke","resource_id":"service-auth-smoke"}'
check "POST audit-service/events (wrong service token)" 401 "$(curl -s -o /dev/null -w '%{http_code}' -X POST -H 'content-type: application/json' -H 'x-service-token: wrong' -d "$BODY" "$AUDIT")"
check "POST audit-service/events (valid service token)" 201 "$(curl -s -o /dev/null -w '%{http_code}' -X POST -H 'content-type: application/json' -H "x-service-token: $SERVICE_TOKEN" -H "x-org-id: a0000000-0000-4000-8000-000000000001" -d "$BODY" "$AUDIT")"

echo "service-auth-smoke: $((total-fail))/$total passed"
[ "$fail" -eq 0 ]
