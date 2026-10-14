#!/usr/bin/env bash
# I72 / J75 — never auto-licence guard.
# Fails if exit/evidence paths introduce licence-adjacent status codes or
# auto_licence:true that could be mistaken for statutory authorisation.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

fail=0

echo "== never-auto-licence: forbidden status tokens in migrations/apps =="
# Ban LICENSED / AUTO_LICENCE as status codes; allow prose "never auto-licence"
if rg -n --glob '!**/node_modules/**' --glob '!**/dist/**' \
  -e "exit_certificate_status.*LICENSED" \
  -e "'LICENSED'" \
  -e '"LICENSED"' \
  -e "status.*=.*'LICENSED'" \
  -e "(^|[^_])auto_licence\"?: ?true" \
  -e "autoLicence: true" \
  packages/db/src/migrations apps 2>/dev/null; then
  echo "FAIL: licence-adjacent status or auto_licence:true found"
  fail=1
else
  echo "ok: no LICENSED status / auto_licence:true"
fi

echo "== never-auto-licence: exit_certificate_status catalogue =="
if rg -n "exit_certificate_status" packages/db/src/migrations | rg -i "LICEN|AUTHORIS|APPROVED_LICENCE"; then
  echo "FAIL: exit_certificate_status domain has licence-adjacent code"
  fail=1
else
  echo "ok: exit_certificate_status stays DRAFT/ISSUED/REVOKED"
fi

echo "== never-auto-licence: evidence APPROVED must not imply licence =="
# Soft check: evidence_pack APPROVED should note HITL / never licence in nearby docs or metadata
if ! rg -q "never auto-licen" docs/DESIGN_SYSTEM.md docs/PRD.md docs/service-boundaries.md; then
  echo "FAIL: docs lost never-auto-licence posture"
  fail=1
else
  echo "ok: docs retain never-auto-licence posture"
fi

if [[ "$fail" -ne 0 ]]; then
  echo "never-auto-licence-audit FAILED"
  exit 1
fi
echo "never-auto-licence-audit PASSED"
