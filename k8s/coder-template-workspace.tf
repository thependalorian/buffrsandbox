# Terraform shape for an untrusted workspace (DEC-35, W19 gate 1)

This is the **draft** Coder v2 Terraform shape for a `code-server` workspace that mirrors
the existing K8s isolation invariants. It is not applied yet. Nothing here provisions
infrastructure; it is repository-shaped prose so the hand-off is reproducible.

## What this file is for

When the owner confirms a Kubernetes target (G-061, DEC-35), Coder templates will be the
provisioner for IDE/VDI workspaces. This file is the draft `kubernetes_pod` template for an
untrusted workspace pod. It exists so the review can compare the Terraform shape against the
K8s shape without waiting for the cluster.

## What the draft template must produce

A pod spec that, at minimum, matches the invariants the repo already encodes in
`k8s/workspace-untrusted-pod.yaml`:

- `runtimeClassName: kata`
- `serviceAccountName: workspace-untrusted`
- `automountServiceAccountToken: false`
- `hostNetwork`, `hostPID`, `hostIPC` all false
- `enableServiceLinks: false`
- pod `securityContext` with `runAsNonRoot: true`, `runAsUser: 1000`, `fsGroup: 2000`, and
  `seccompProfile.type: RuntimeDefault`
- one container named `code-server`, image `codercom/code-server:4.136.2`, `imagePullPolicy:
  Always`
- container `securityContext` with `privileged: false`, `allowPrivilegeEscalation: false`,
  `readOnlyRootFilesystem: true`, and `capabilities.drop: ["ALL"]`
- writable `emptyDir` mounts for `/tmp` and `/home/coder`
- probes on `httpGet /healthz:8080`
- resource requests/limits, and no `env` with platform credentials

The Terraform template should express these as the minimum a workspace may be provisioned
with. Any deviation is a failing guard finding in `scripts/guard-k8s-isolation.mjs` or a new
gate.

## What is intentionally not in this draft

- A real cluster, a real Coder installation, a real Terraform state, or any `terraform apply`.
  This file is draft code, not infrastructure.
- The egress control. That is gate 3, encoded in `k8s/networkpolicy-untrusted.yaml` and the
  CNI verification notes. The template should reference the namespace that carries that policy;
  it should not relax it.
- GPU notebook profiles. Those are gate 4, and only on explicit pilot request.

## How to validate once a Kubernetes target and Coder exist

1. Render the template to a pod YAML for the target namespace.
2. Run `node scripts/guard-k8s-isolation.mjs` against the rendered pod. Expected: exit 0 with
   no findings.
3. Apply the pod in its own namespace, confirm the `kata` runtime, and run
   `python3 k8s/boot-time.measure.py` to record the real boot time.
4. Record the dated result in `docs/GAPS.md` G-083 Evidence and the gate-1 and gate-2 rows in
   `docs/IMPLEMENTATION_PLAN.md` W19, and update `docs/TESTING.md` and `docs/SECURITY.md` if the
   production control description needs it.

## Current state

Draft only. No Terraform is applied. No Coder component exists in the repo. The Docker
provisioner stays the local/dev provisioner so single-host mode keeps working.
