#!/usr/bin/env bash
# Naming + unbundle audit — docs/naming-conventions.md §1.4 / §5 + service-boundaries.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
fail=0

echo "== naming-unbundle-audit =="

# --- Cross-read: bank tables outside bank-simulator ---
if rg -n --glob '!**/node_modules/**' --glob '!**/dist/**' \
  -e 'FROM[[:space:]]+bank_accounts|JOIN[[:space:]]+bank_accounts|FROM[[:space:]]+transactions|JOIN[[:space:]]+transactions' \
  apps --glob '**/src/**/*.ts' 2>/dev/null \
  | grep -v 'apps/bank-simulator-service/' ; then
  echo "FAIL: bank_accounts/transactions SQL outside bank-simulator-service"
  fail=1
else
  echo "ok: no cross-service bank_accounts/transactions SQL"
fi

# --- Bank must not read merchants (SQL only; ignore comments) ---
if rg -n --glob '!**/node_modules/**' \
  -e 'JOIN[[:space:]]+merchants|FROM[[:space:]]+merchants' \
  apps/bank-simulator-service --glob '**/*.{ts,js,sql}' 2>/dev/null \
  | rg -v '^\S+:\s*//' | rg -v 'No JOIN merchants'; then
  echo "FAIL: bank-simulator-service must not JOIN/FROM merchants"
  fail=1
else
  echo "ok: bank-simulator does not read merchants"
fi

# --- Namibia-qr must not touch bank tables via SQL ---
if rg -n --glob '!**/node_modules/**' \
  -e 'FROM[[:space:]]+bank_accounts|INSERT[[:space:]]+INTO[[:space:]]+transactions|FROM[[:space:]]+transactions' \
  apps/namibia-qr-service 2>/dev/null; then
  echo "FAIL: namibia-qr-service must use UPSTREAM_BANK HTTP, not bank SQL"
  fail=1
else
  echo "ok: namibia-qr has no bank table SQL"
fi

# --- Migration filename anti-patterns ---
bad_names=0
for f in packages/db/src/migrations/*.sql; do
  base=$(basename "$f")
  if echo "$base" | rg -qi 'open_questions|closures|backlog|ticket|^[0-9]+_fix_'; then
    echo "FAIL: backlog/ticket migration filename: $base"
    bad_names=1
    fail=1
  fi
done
if [[ "$bad_names" -eq 0 ]]; then
  echo "ok: migration filenames domain-first"
fi

# --- New catch-all names (grandfather 0011_phase5_extensions.sql only) ---
catch_fail=0
for f in packages/db/src/migrations/*.sql; do
  base=$(basename "$f")
  if echo "$base" | rg -qi 'phase[0-9]|extensions'; then
    if [[ "$base" != "0011_phase5_extensions.sql" ]]; then
      echo "FAIL: catch-all migration name (only 0011_phase5_extensions.sql grandfathered): $base"
      catch_fail=1
      fail=1
    fi
  fi
done
if [[ "$catch_fail" -eq 0 ]]; then
  echo "ok: no new phase*/extensions* migration names"
fi

# --- 0007 ownership block comment ---
if ! rg -q 'Per-service ownership|HISTORICAL BUNDLE' packages/db/src/migrations/0007_synthetic_core.sql; then
  echo "FAIL: 0007_synthetic_core.sql missing ownership header comment"
  fail=1
else
  echo "ok: 0007 ownership header present"
fi

# --- Registry parity: every *.sql in MIGRATION_FILES ---
while IFS= read -r f; do
  base=$(basename "$f")
  if ! rg -q "\"$base\"" packages/db/src/index.ts; then
    echo "FAIL: $base not listed in MIGRATION_FILES"
    fail=1
  fi
done < <(ls packages/db/src/migrations/*.sql | sort)
echo "ok: MIGRATION_FILES registry parity checked"

# --- 0046 must drop the three cross-service FKs ---
if [[ ! -f packages/db/src/migrations/0046_decouple_0007_cross_service_fks.sql ]]; then
  echo "FAIL: 0046_decouple_0007_cross_service_fks.sql missing"
  fail=1
else
  for c in bank_accounts_customer_id_fkey transactions_merchant_id_fkey namqr_transactions_account_id_fkey; do
    if ! rg -q "$c" packages/db/src/migrations/0046_decouple_0007_cross_service_fks.sql; then
      echo "FAIL: 0046 must DROP CONSTRAINT $c"
      fail=1
    fi
  done
  echo "ok: 0046 drops cross-service FKs"
fi

# --- Trace DRY: no local function traceMiddleware in apps ---
if rg -n 'function[[:space:]]+traceMiddleware' apps --glob '**/src/**/*.ts' 2>/dev/null; then
  echo "FAIL: local traceMiddleware still defined — use @buffrsandbox/telemetry"
  fail=1
else
  echo "ok: no local traceMiddleware (shared package)"
fi

# --- Doc drift: naming-conventions must not attribute bank tx reads to synthetic ---
if rg -n 'synthetic.*\/transactions|/transactions.*synthetic' docs/naming-conventions.md 2>/dev/null \
  | rg -i 'serve|own|read' ; then
  # Allow historical mentions in anti-pattern examples only if carefully worded.
  # Fail if synthetic row still claims /transactions ownership.
  if rg -n 'Synthetic data.*\/transactions|does not serve reads outside its own `/catalog` and `/transactions`' docs/naming-conventions.md; then
    echo "FAIL: naming-conventions.md still attributes bank transaction reads to synthetic"
    fail=1
  fi
fi
if rg -q 'does not serve reads outside its own `/catalog` and `/transactions`' docs/naming-conventions.md; then
  echo "FAIL: naming-conventions.md synthetic row still lists /transactions"
  fail=1
else
  echo "ok: naming-conventions synthetic row does not claim /transactions"
fi

# --- Ban phase-number / teaser-flag product labels in app copy ---
phase_label_fail=0
if rg -n -i 'phase[\s_-]*5|PHASE5|feature-flagged|feature_flagged|PHASE5_' \
  apps \
  --glob '!**/node_modules/**' \
  --glob '!**/.next/**' \
  2>/dev/null; then
  echo "FAIL: phase-number or teaser-flag labels in apps/ (use domain names; see docs/innovation-sandbox-extensions.md)"
  phase_label_fail=1
  fail=1
else
  echo "ok: no phase-number / teaser-flag labels in apps/"
fi

if [[ "$fail" -ne 0 ]]; then
  echo "naming-unbundle-audit FAILED"
  exit 1
fi
echo "naming-unbundle-audit PASSED"
