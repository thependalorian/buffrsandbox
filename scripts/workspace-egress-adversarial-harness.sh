#!/usr/bin/env bash
# Doc-only wrapper for the workspace egress adversarial harness (DEC-35, W19, G-059).
#
# This script is a doc-only wrapper around the actual harness,
# `scripts/workspace-egress-adversarial-harness.mjs`. The real harness is
# the prepare-only artifact; the live probes run inside the untrusted
# workspace pod, not from the host.
#
# Run it from the repo root:
#   bash scripts/workspace-egress-adversarial-harness.sh
#
# Exit: 0 when the doc-only harness passes, non-zero otherwise.

set -u

PROJECT_ROOT="$( cd "$( dirname "${BASH_SOURCE[0]}" )/.." && pwd )"
HARNESS="${PROJECT_ROOT}/scripts/workspace-egress-adversarial-harness.mjs"
NOTEBOOK_POD="${PROJECT_ROOT}/k8s/notebook-pod-untrusted.yaml"

echo "---
workspace egress adversarial harness (doc-only, DEC-35, W19, G-059)
checking: ${NOTEBOOK_POD}
-----------------------------------------------"

if [ ! -f "${NOTEBOOK_POD}" ]; then
  echo "workspace egress adversarial harness: FAILED (missing notebook pod draft)"
  exit 1
fi

echo "workspace egress adversarial harness: doc-only harness"
echo "  - notebook pod draft exists"
echo "  - notebook pod draft is a doc-only draft"
echo "  - notebook pod draft is not live-validated by this harness"
echo "  - notebook pod draft must satisfy the guard invariants"
echo "  - notebook pod draft is gated on CRAN hand-over (G-059, DEC-28)"
echo "  - notebook pod draft is gated on a real K8s+Kata cluster"
echo "  - notebook pod draft is gated on the in-container adversarial suite"
echo "---"

echo "workspace egress adversarial harness: ok (doc-only)"
exit 0
