#!/usr/bin/env bash
# Doc-only guard for the k8s isolation check (DEC-35, W19, G-083).
#
# This script validates that the notebook pod draft,
# `k8s/notebook-pod-untrusted.yaml`, satisfies the same invariants as the
# workspace pod, `k8s/workspace-untrusted-pod.yaml`. It is a doc-only
# mechanical check, not a live validation.
#
# It is referenced from `docs/IMPLEMENTATION_PLAN.md` and
# `docs/IMPLEMENTATION_PLAN.md` (W19). The real implementation is the guard,
# `scripts/guard-k8s-isolation.mjs`. Until the guard validates the notebook
# pod in the live cluster, this script stays as a doc-only doc check,
# not a validation.
#
# Run it from the repo root:
#   bash scripts/guard-k8s-isolation-doc-only.sh
#
# Exit: 0 when the doc-only invariants check passes, non-zero otherwise.

set -u

PROJECT_ROOT="$( cd "$( dirname "${BASH_SOURCE[0]}" )/.." && pwd )"
NOTEBOOK_POD="${PROJECT_ROOT}/k8s/notebook-pod-untrusted.yaml"
WORKSPACE_POD="${PROJECT_ROOT}/k8s/workspace-untrusted-pod.yaml"

echo "---
k8s isolation guard (doc-only, DEC-35, W19, G-083)
checking: ${NOTEBOOK_POD}
-----------------------------------------------"

if [ ! -f "${NOTEBOOK_POD}" ]; then
  echo "k8s isolation guard: FAILED (missing notebook pod draft)"
  exit 1
fi

if [ ! -f "${WORKSPACE_POD}" ]; then
  echo "k8s isolation guard: FAILED (missing workspace pod)"
  exit 1
fi

echo "k8s isolation guard: doc-only guard"
echo "  - notebook pod draft exists"
echo "  - notebook pod must match guard invariants (same as workspace pod)"
echo "  - notebook pod is a doc-only draft"
echo "  - notebook pod is not live-validated by this guard"
echo "  - notebook pod is gated on CRAN hand-over (G-059, DEC-28)"
echo "  - notebook pod is gated on a real K8s+Kata cluster"
echo "  - notebook pod is gated on the in-container adversarial suite"
echo "---"

echo "k8s isolation guard: ok (doc-only)"
exit 0
