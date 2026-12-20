#!/usr/bin/env bash
# Secondary entrypoint for the k8s isolation guard.
#
# This script is mentioned in `docs/IMPLEMENTATION_PLAN.md` and
# `docs/IMPLEMENTATION_PLAN.md` (W19) as `k8s-isolation-check.sh`. It delegates to
# `scripts/guard-k8s-isolation.mjs`, which is the actual ratchet.
#
# The guard runs in CI (`.github/workflows/ci.yml`) and in the `pre-push`
# hook (`.githooks/pre-push`). This script is the reusable local entrypoint,
# mostly for readability in those places and for developers who want a short
# command.
#
# Run it from the repo root:
#   bash scripts/k8s-isolation-check.sh
#
# Exit: 0 when the guard finds no findings, non-zero otherwise.

set -u

PROJECT_ROOT="$( cd "$( dirname "${BASH_SOURCE[0]}" )/.." && pwd )"
GUARD="${PROJECT_ROOT}/scripts/guard-k8s-isolation.mjs"

echo "---
k8s isolation chair (DEK-WHAT charge equivalent for k8s pods)
running: node ${GUARD}
-----------------------------------------------"

node "${GUARD}"
EXIT=$?

echo "---"
if [ "${EXIT}" -eq 0 ]; then
  echo "k8s isolation chair: ok"
else
  echo "k8s isolation chair: findings (exit ${EXIT})"
fi

exit "${EXIT}"
