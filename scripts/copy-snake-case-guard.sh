#!/usr/bin/env bash
# Copy hygiene guard — docs/ux-audit-method.md row 8: raw snake_case
# identifiers (table/column names, enum codes) must never leak into
# user-facing JSX text. This is a heuristic, not a parser: it flags a
# lowercase snake_case word sitting directly between JSX tags
# (`>some_thing<`), which is where copy actually renders, and ignores
# attributes, imports, and code (those aren't user-facing).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
fail=0

echo "== copy-snake-case-guard =="

if rg -n --glob '!**/node_modules/**' --glob '!**/dist/**' --glob '!**/.next/**' \
  -e ">[A-Za-z0-9 ,.'\":/()-]*[a-z][a-z]+_[a-z][a-z_]*[A-Za-z0-9 ,.'\":/()-]*</" \
  apps/web/app apps/web/components apps/web/features \
  apps/marketing/app apps/marketing/components \
  --glob '**/*.tsx' 2>/dev/null; then
  echo "FAIL: snake_case identifier found directly in JSX text (see matches above) — reword for the persona reading it, or move the raw value into a code-only attribute/comment"
  fail=1
else
  echo "ok: no snake_case identifiers found in JSX text content"
fi

exit $fail
