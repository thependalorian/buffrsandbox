# Production compute-plane artifacts (DEC-35, W19)

These are the gate-1, gate-2 and gate-3 pieces for the production compute plane. They live in
the repo so the cluster hand-off is reproducible; they are not applied by CI and they do not
provision anything. Gate 4 notebook draft artifacts live in `k8s/jupyterhub-values.yaml`,
`k8s/notebook-pod-untrusted.yaml`, `scripts/generate-jupyterhub-values.mjs` and
`docs/COMPUTE_PLANE_TARGET.md`.

## Files

- `runtime-class.yaml` — a `RuntimeClass` named `kata` for untrusted workspace/notebook
  pods. Includes `scheduling.nodeSelector` so pods do not silently land on nodes without
  Kata, and `overhead.podFixed` so the scheduler accounts for the guest kernel and the
  kata shim. Trusted platform services (the 53 NestJS services) stay on runc with no
  `runtimeClassName` set.
- `workspace-untrusted-pod.yaml` — the untrusted workspace pod under Kata. Keeps the
  existing invariants and fixes the four defects the review flagged: `serviceAccountName:
  workspace-untrusted`; `automountServiceAccountToken: false`; `hostNetwork/hostPID/hostIPC`
  off; `enableServiceLinks: false`; `seccompProfile RuntimeDefault`; writable `emptyDir` for
  `/tmp` and `/home/coder`; `readinessProbe`/`livenessProbe` on `/healthz:8080`; empty `env`;
  `imagePullPolicy: Always`.
- `networkpolicy-untrusted.yaml` — gate 3 control: default-deny Ingress+Egress in
  `workspace-demo`, plus an allow rule for DNS (UDP+TCP 53 in `kube-system`) and the egress
  gateway pod. Without this the pod is hardware-isolated but still free to reach the internet.
- `serviceaccount-workspace-untrusted.yaml` — a dedicated `ServiceAccount` with
  `automountServiceAccountToken: false`.
- `boot-time.measure.py` — submits the pod and reads two fields: `running.startedAt` (guest
  kernel + container start) and the `Ready` condition (usable). Reports cold vs warm and N
  iterations. Target ~150–300 ms, but the number comes from the cluster, not this machine.
- `scripts/guard-k8s-isolation.mjs` — reusable CI/hook ratchet for the isolation invariants; fails
  on any Kata pod that would crash at runtime or leave the API reachable. Run `node scripts/guard-k8s-isolation.mjs`.
- `README.md` — this file.

## Docker path versus this directory

Docker does not make virtual machines: runc containers share the host kernel. The Docker provisioner in
`apps/workspace-service` reaches a VM boundary only when the daemon has a VM-backed runtime registered and
`WORKSPACE_DOCKER_RUNTIME` names it (`kata-runtime` or `runsc`). The `kata` RuntimeClass here is the same
boundary on Kubernetes. See `docs/SECURITY.md` (Docker runtime and VMs).

## Where the guard runs

- CI: the guard runs in `.github/workflows/ci.yml` as its own job (`k8s-isolation`), only on
  pull requests that touch `k8s/`.
- Git: the `pre-push` hook runs the guard when `k8s/*.yaml` is staged. The hook does not run if
  no YAML under `k8s/` is staged.
- Local: you can still run `node scripts/guard-k8s-isolation.mjs` by hand.

## What the review found and fixed

1. `readOnlyRootFilesystem: true` with no mounts would crash `code-server` on `EACCES`.
   Fixed with writable `emptyDir` for `/tmp` and `/home/coder`.
2. The `RuntimeClass` had no `scheduling` and no `overhead`. Fixed: pin by node label and
   add `overhead.podFixed: { cpu: 250m, memory: 160Mi }` (start value; replace with measured
   node numbers).
3. An untrusted pod with the default service account can reach the API. Fixed: dedicated
   `ServiceAccount` and `automountServiceAccountToken: false`.
4. Gate 3 was missing. Added `networkpolicy-untrusted.yaml`, the blocklist ConfigMap, and the
   Cilium FQDN example.
5. The harness measured `.status.startTime`, which is admission time, not boot. Fixed: it now
   measures `running.startedAt` and `Ready`, with cold vs warm and N iterations.
6. Gate 1 and gate 4 were missing as repo artifacts. Added the Coder Terraform draft, the compute
   plane target doc, the notebook draft values and pod, and the generator stub.

## How to run (once a Kubernetes cluster with Kata and a CNI exists)

```
python3 k8s/boot-time.measure.py
# by hand:
kubectl apply -f k8s/runtime-class.yaml
kubectl apply -f k8s/serviceaccount-workspace-untrusted.yaml
kubectl apply -f k8s/workspace-untrusted-pod.yaml -n workspace-demo
kubectl get pod -n workspace-demo -l workload=untrusted \
  -o jsonpath='{.items[0].status.containerStatuses[0].state.running.startedAt}'
```

Delete the demo pod after the measurement:
`kubectl delete pod workspace-untrusted-example -n workspace-demo`.

Cilium or Calico is a hard prerequisite. Flannel does not enforce NetworkPolicy. DNS breaks
first when egress is denied, so the DNS allow must be present from the start.

Gate 1 (control plane) and gate 4 (notebooks) are drafted in the repo but not built: see
`docs/COMPUTE_PLANE_TARGET.md` and the notebook draft artifacts. Gate 3 is drafted here but gated
on the CRAN hand-over evidence (G-059, DEC-28) and the in-container adversarial probes
(`scripts/workspace-egress-probes.mjs`).

## Honest current state (2026-11-24)

- The guard passes on the Kata pod with no findings. The boot-time harness exits 1 with `"reason":"no cluster"`. The adversarial harness exits 0 in prepare mode and exits 1 on `--run` (live run refused) and runs nothing itself: the probes are `scripts/workspace-egress-probes.mjs`, which runs inside the pod and exits 2 without `WORKSPACE_EGRESS_ADVERSARIAL=1`. The notebook generator reads `notebook_profile`/`ml_feature_manifest` and renders KubeSpawner values plus one Kata pod per profile into gitignored `k8s/generated/`; it exits 2 without `DATABASE_URL`. Nothing in this directory is applied and no live isolation has been measured. Gate-1/gate-3/gate-4 artifacts written: `k8s/coder-template-workspace.tf`, `k8s/egress-blocklist.configmap.yaml`, `k8s/cilium-fqdn-policy.example.yaml`, `k8s/jupyterhub-values.yaml`, `k8s/notebook-pod-untrusted.yaml`, plus the canonical docs `docs/COMPUTE_PLANE_TARGET.md`, `docs/COMPUTE_PLANE_TARGET.md`, and `docs/COMPUTE_PLANE_TARGET.md`.
