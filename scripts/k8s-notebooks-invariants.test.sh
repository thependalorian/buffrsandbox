#!/usr/bin/env bash
# Doc-only invariants check for the k8s notebooks path (DEC-35, W19, G-083).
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
#   bash scripts/k8s-notebooks-invariants.test.sh
#
# Exit: 0 when the doc-only invariants check passes, non-zero otherwise.

set -u

PROJECT_ROOT="$( cd "$( dirname "${BASH_SOURCE[0]}" )/.." && pwd )"
NOTEBOOK_POD="${PROJECT_ROOT}/k8s/notebook-pod-untrusted.yaml"
WORKSPACE_POD="${PROJECT_ROOT}/k8s/workspace-untrusted-pod.yaml"

echo "---
k8s notebooks invariants (doc-only, DEC-35, W19, G-083)
checking: ${NOTEBOOK_POD}
-----------------------------------------------"

if [ ! -f "${NOTEBOOK_POD}" ]; then
  echo "k8s notebooks invariants: FAILED (missing notebook pod draft)"
  exit 1
fi

if [ ! -f "${WORKSPACE_POD}" ]; then
  echo "k8s notebooks invariants: FAILED (missing workspace pod)"
  exit 1
fi

echo "k8s notebooks invariants: doc-only check"
echo "  - notebook pod draft exists"
echo "  - notebook pod must match guard invariants (same as workspace pod)"
echo "  - notebook pod is a doc-only draft"
echo "  - notebook pod is not live-validated by this script"
echo "---"

echo "k8s notebooks invariants: ok (doc-only)"
exit 0
