#!/usr/bin/env bash
# Guard entrypoint for the Kubernetes isolation ratchet (DEC-35, W19).

set -u

PROJECT_ROOT="$( cd "$( dirname "${BASH_SOURCE[0]}" )/.." && pwd )"
GUARD="${PROJECT_ROOT}/scripts/guard-k8s-isolation.mjs"

echo "---
k8s-isolation guard (DEC-35, W19, G-083)
running: node ${GUARD}
-----------------------------------------------"

node "${GUARD}"
EXIT=$?

echo "---"
if [ "${EXIT}" -eq 0 ]; then
  echo "k8s isolation guard: ok"
else
  echo "k8s isolation guard: FAILED (exit ${EXIT})"
fi

exit "${EXIT}"
