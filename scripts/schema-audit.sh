#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
MIG="$ROOT/packages/db/src/migrations"
fail=0

echo "Checking migrations for Wiebe anti-patterns..."
if rg -n "CREATE TYPE .* AS ENUM" "$MIG"; then
  echo "FAIL: native enums found"
  fail=1
else
  echo "ok: no native enums"
fi

if rg -n "ON DELETE CASCADE" "$MIG"; then
  echo "FAIL: ON DELETE CASCADE found"
  fail=1
else
  echo "ok: no ON DELETE CASCADE"
fi

if rg -n "CREATE TRIGGER|CREATE FUNCTION|CREATE PROCEDURE" "$MIG"; then
  echo "FAIL: triggers/procs found"
  fail=1
else
  echo "ok: no triggers/procs"
fi

if ! rg -n "FORCE ROW LEVEL SECURITY" "$MIG/0003_audit_events.sql" >/dev/null; then
  echo "FAIL: audit FORCE RLS missing"
  fail=1
else
  echo "ok: audit FORCE RLS"
fi

if ! rg -n "NUMERIC\(15,2\)" "$MIG" >/dev/null; then
  echo "FAIL: money NUMERIC missing"
  fail=1
else
  echo "ok: NUMERIC(15,2) present"
fi

status_logs=$(rg -l "_status_log" "$MIG" | wc -l | tr -d ' ')
echo "ok: status_log files touched=${status_logs}"

# Post-0045: status_log companions for 0007 stateful tables
for t in bank_account_status_log transaction_status_log namqr_transaction_status_log; do
  if ! rg -q "CREATE TABLE IF NOT EXISTS $t" "$MIG"; then
    echo "FAIL: missing $t (expected in 0045_namqr_and_bank_status_logs.sql)"
    fail=1
  else
    echo "ok: $t present"
  fi
done

# Post-0046: new migrations (0047+) must not reintroduce cross-service FKs to wrong owners.
# Scan files numerically after 0046 for REFERENCES to synthetic_customers / merchants from bank-ish tables,
# or REFERENCES bank_accounts from namqr_transactions-shaped creates.
while IFS= read -r f; do
  base=$(basename "$f")
  num=${base%%_*}
  # only check migrations after 0046
  if [[ "$num" =~ ^[0-9]+$ ]] && (( 10#$num > 46 )); then
    if rg -n "REFERENCES[[:space:]]+synthetic_customers|REFERENCES[[:space:]]+merchants" "$f"; then
      echo "FAIL: $base reintroduces cross-service FK to synthetic/merchants"
      fail=1
    fi
  fi
done < <(ls "$MIG"/*.sql)

exit "$fail"
