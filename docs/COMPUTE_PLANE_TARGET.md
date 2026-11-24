---
status: canonical
owner: Platform lead
last_reviewed: 2026-11-24
supersedes:
superseded_by:
---

# Production compute-plane target shape (DEC-35, W19, gate 1)

Authoritative target shape for the production compute plane. The implementation plan lives in
`docs/IMPLEMENTATION_PLAN.md` W19, the gap in `docs/GAPS.md` G-083, the to-do in `docs/W19_TO_DO.md`,
and the gate-2 artifacts in `k8s/`. This file is the written control target; it is not a provisioned
cluster and nothing in this directory has been deployed.

## Goal

Define a single, auditable shape for the production compute plane that keeps the 53 existing
NestJS services on `runc` and routes untrusted workspace and notebook pods onto a strongly isolated
Kata path, with a per-namespace default-deny network control, and with no platform credentials anywhere
in the path. Keep the Docker provisioner as the local/dev fallback so single-host mode stays runnable.

## Horizontal and vertical slices

- **Horizontal slice:** a Kubernetes control plane that can host the existing 53
  NestJS services (plain `runc` pods, no RuntimeClass needed for them) plus the untrusted
  Kata path for workspace and notebook pods. Same control plane, different runtime per
  workload. Read the slice map in `docs/API.md` if you need to trace a pod back to a service.
- **Vertical slice:** the untrusted path end to end — Kata pod, dedicated
  `ServiceAccount`, per-namespace default-deny `NetworkPolicy`, blocked egress targets, DNS
  allow pattern, and the single user-facing entry point (`code-server` for IDE/VDI workspaces,
  JupyterLab for notebook tier). Each artifact below maps to one bit of that vertical slice.
- **Institution replicas:** per-institution sandbox namespaces are the unit of isolation, not the
  per-participant runtime. The architecture reads institution isolation from
  `docs/ARCHITECTURE.md §5.5`.

## Runtime split

- **runc (default):** the 53 existing NestJS services. No changed runtime, no changed image
  policy. Plain Kubernetes pods on the same control plane.
- **kata (untrusted only):** workspace and notebook pods. A `RuntimeClass` named `kata` that
  pins onto Kata nodes by node label, and carries an `overhead.podFixed` budget so the
  scheduler is honest about the guest overhead. The `RuntimeClass` is the single source of
  truth for the untrusted runtime; the pod spec references it by name.

## Namespace strategy

- One sandbox namespace per sandbox. `workspace-demo` is the reviewed example namespace.
- The untrusted pods run in the sandbox namespace. The control-plane services run in their own
  namespaces. The network policy is per-namespace, so a compromised workspace pod is scoped to
  its sandbox namespace, not the cluster.
- DNS and the egress path are allowed only per namespace policy, never globally.
- Namespace per institution, not universe. Institutions are isolated already by the API layer
  (`docs/API.md`); the compute plane does not re-derive that boundary by accident.

## Egress access path for workspace pods

The wire contract is HTTP only. Workspace pods may not have any other network access. If a
workspace needs to reach a partner-test host, that host goes through the same egress path, with
a named reason and review date in the FQDN allow-list. Do not open pod-to-internet as a fallback
configuration.

## Coder Terraform shape

We will provision `code-server` workspaces with a Coder v2 `kubernetes_pod` template. The
template prose is the reviewable artifact; the Terraform is not applied yet.

Open file: `k8s/coder-template-workspace.tf`. Review it against the guard invariants in
`scripts/guard-k8s-isolation.mjs`. The template must emit a pod that satisfies the same
invariants as `k8s/workspace-untrusted-pod.yaml`.

Do not apply this yet. Do not make it apply in CI. Keep it as the documented shape we will use.

## What each file is for

- `k8s/runtime-class.yaml` — defines the `kata` `RuntimeClass` and pins it by node label.
- `k8s/workspace-untrusted-pod.yaml` — the minimal reviewable untrusted pod, used by the guard.
- `k8s/serviceaccount-workspace-untrusted.yaml` — the dedicated `ServiceAccount` for untrusted pods.
- `k8s/networkpolicy-untrusted.yaml` — the per-namespace default-deny policy and the allowed DNS and
  egress-gateway paths.
- `k8s/egress-blocklist.configmap.yaml` — always-blocked egress destinations, as network-layer config.
- `k8s/cilium-fqdn-policy.example.yaml` — the Cilium FQDN allow-list pattern for partner-test
  host allow-listing.
- `k8s/coder-template-workspace.tf` — the Coder Terraform template prose for `code-server` pods.
- `k8s/jupyterhub-values.yaml` — the draft JupyterHub + KubeSpawner values shape.
- `k8s/notebook-pod-untrusted.yaml` — the draft untrusted notebook pod.
- `k8s/boot-time.measure.py` — the boot-time harness (repo-only, exits 1 with no cluster).

## What is not provisioned yet

- No Kubernetes control plane is running on this machine.
- No Kata node exists to confirm the workspace pod on Kata.
- No `NetworkPolicy` enforcement exists to confirm it blocks what it claims.
- No Coder or JupyterHub is deployed.
- No production secrets path is provisioned.
- No Jupyter pod has run.
- The generator now reads `notebook_profile` and `ml_feature_manifest` from the dev database and
  renders values plus Kata pod specs, but no JupyterHub release exists and no notebook pod has been
  created from them.

## Current environment constraints

`kubectl` points at `colima`. The API is refused. `colima start` timed out. This means:

- No Kubernetes API reachable.
- No `RuntimeClass` apply.
- No pod submit.
- No `NetworkPolicy` enforcement confirmation.
- No `cilium status` to check.
- No `kubectl get ...` to run against the cluster.
- The boot-time harness exits 1 with `"reason":"no cluster"` when there is no cluster and the
  referenced cluster command is not present.

This is why the as-built state is repo-only in this session. Do not fake live results.

## Order of work

1. Write the target shape prose and the Coder template draft (this file + `k8s/coder-template-workspace.tf`).
2. Write the gate-2 pod, RuntimeClass, service account, network policy, blocklist, Cilium FQDN example,
   and boot-time harness (already in `k8s/`).
3. Write the guard (`scripts/guard-k8s-isolation.mjs`) and wire it into CI and the `pre-push` hook so the
   invariants are enforced on every PR and push that touches `k8s/`. This session does not touch CI or
   hook wiring because it already references the guard before this session (no change needed).
4. Write the gateway / controller name and service prefix guards (`docs/API.md`, `docs/DESIGN_SYSTEM.md`)
   if the Fluent Bit path and any incoming gateway path need naming guidance; otherwise skip.
5. Write the gate-3 artifacts (network policy, blocklist, Cilium FQDN example, adversarial harness stub,
   CNI verification doc). This gate is gated on CRAN hand-over evidence (G-059, DEC-28) and on a real
   cluster; in this session the harness is write-only and prepare-only.
6. Write the gate-4 JupyterHub+KubeSpawner draft (values, generator stub, draft notebook pod, notebook
   tier doc). This gate is gated on gate 3 and on a real cluster plus a database connection; in this
   session the generator is write-only and exits 2 without `DATABASE_URL`.
7. Close the gate only when a dated passing check exists in the Evidence cell.

## Honest current state

- Target shape: written (`docs/COMPUTE_PLANE_TARGET.md` + `k8s/coder-template-workspace.tf`).
- No cluster, no Kata runtime confirmation, no boot-time number, no Jupyter pod, no notebook_profile
  provisioned.
