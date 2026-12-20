---
status: canonical
owner: Platform lead
last_reviewed: 2026-11-24
supersedes:
superseded_by:
---

# Production compute-plane target shape (DEC-35, W19, gate 1)

Authoritative target shape for the production compute plane. The implementation plan lives in
`docs/IMPLEMENTATION_PLAN.md` W19, the gap in `docs/GAPS.md` G-083, the to-do in `docs/COMPUTE_PLANE_TARGET.md`,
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

---

## Merged content (2026-12-11)

The following documents are now superseded by this file and their content is consolidated here:
`docs/COMPUTE_PLANE_TARGET.md`, `docs/COMPUTE_PLANE_TARGET.md`, `docs/NOTEBOOK_TIER.md`, `docs/CNI_VERIFICATION.md`.

### From `docs/COMPUTE_PLANE_TARGET.md` — W19 to-do checklist (DEC-35)

Ground rules: do not provision/deploy/purchase infrastructure until owner confirms hosting target and budget (G-061) and CRAN hand-over evidence (G-059). Keep gates in order. Gate 4 (notebooks) does not start before gate 3 (network enforcement). Every artifact lands in the repo. Validation runs first; a gate closes only on a dated passing check in its Evidence cell.

Pre-flight (no code change): owner confirms hosting target/budget (G-061), secrets manager, GPU notebook pilot decision.

Gate 1 — Control plane: target cluster shape drafted; Coder Terraform shape drafted (`k8s/coder-template-workspace.tf`); Docker provisioner retained for local/dev; canonical docs updated. All repo-only items done.

Gate 2 — Kata isolation on workspace pods only: artifacts present (`runtime-class.yaml`, `workspace-untrusted-pod.yaml`, `networkpolicy-untrusted.yaml`, `serviceaccount-workspace-untrusted.yaml`, `boot-time.measure.py`); guard `scripts/guard-k8s-isolation.mjs` exits 0 with no findings; YAML invariants pass; Python harness compiles and exits 1 `reason: no cluster`. Cluster validation pending (apply RuntimeClass, confirm pod runtime, measure boot time, record dated result, update TESTING.md).

Gate 3 — Default-deny network per namespace: per-sandbox NetworkPolicy template, always-blocked destinations configmap, DNS allow, Cilium FQDN example, CNI verification doc. Adversarial harness stub exits 0 prepare / 1 `--run`. In-container probes written (`scripts/workspace-egress-probes.mjs`) refusing without `WORKSPACE_EGRESS_ADVERSARIAL=1`. Live run gated on CRAN hand-over (G-059, DEC-28) plus cluster.

Gate 4 — JupyterHub + KubeSpawner notebooks: draft values and notebook pod, model adapter abstract, generator reads `notebook_profile`/`ml_feature_manifest` and renders into `k8s/generated/` (gitignored). GPU profiles only on explicit pilot. Stand-in `credit-risk-basic` stays labelled (G-062).

Close-out: all four gates need dated passing checks; G-083 closed or re-scoped; canonical docs reflect as-built state; no unrequested feature.

### From `docs/COMPUTE_PLANE_TARGET.md` — execution plan (repo-shaped, DEC-35)

Honest ceilings: no live cluster; gate 3 adversarial in-container only; gate 4 generator DB-dependent; no gate closure on intent; no air-gapped claim.

In scope: read artifacts, update guard, add gate-1/3/4 repo artifacts, wire guards into CI/pre-push, update canonical docs, run validation commands.

Out of scope: no cluster, no Kata confirmation, no boot-time number, no Terraform apply, no helm install, no DB provisioning.

Validation commands: node --check guard; node guard; node --check adversarial harness; adversarial --run (exits 1); node --check generator; generator (exits 2 without DB); py_compile boot-time; boot-time (exits 1 no cluster); doc-canon-check; bash .githooks/pre-push.

### From `docs/NOTEBOOK_TIER.md` — notebook tier (DEC-35, gate 4)

Provider: JupyterHub + KubeSpawner. Config layer: `notebook_profile` column on `ml_sandbox_sessions` and `ml_feature_manifest` type_definition domain; generator renders profileList plus one Kata pod per profile into `k8s/generated/`. Data access: HTTP from `ml-sandbox-service` with org_id and ETA evidence row; no mounts; writable storage emptyDir only. Isolation: same guard invariants as workspace pods. Egress: same namespace NetworkPolicy; Cilium FQDN pattern for partner-test hosts. CPU-first; GPU profiles only on explicit pilot; model adapter abstract (`ModelClient`). Not in scope: no JupyterHub component, no notebook_profile wired to running pod, no notebook pod run, stand-in stays stand-in (G-062).

### From `docs/CNI_VERIFICATION.md` — CNI verification (gate 3)

Hard prerequisite: CNI must enforce NetworkPolicy. Acceptable: Cilium or Calico. Not acceptable: Flannel. Verify CNI name/version; enforcement on; default-deny active for untrusted namespace (Ingress+Egress); DNS resolves; egress-gateway path only; always-blocked CIDRs unreachable; Cilium FQDN pattern for partner-test hosts. Not in scope: no cluster, no CNI, no policy applied, no probe run. Update steps when cluster exists: run verification, run in-container probes, record dated result in G-059 Evidence and gate-3 row, update SECURITY.md §3 if needed.
