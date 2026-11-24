---
status: canonical
owner: Buffy
last_reviewed: 2026-11-24
---

# W19 execution plan (repo-shaped, DEC-35)

Goal: make the repo hold everything that can exist without a real Kubernetes+Kata cluster, a proven
CRAN hand-over, and a connection to the dev database — and make the gate-2 guard actually validate the
pod file that is in the repo now.

Honest ceilings in this session
- No live cluster on this machine. `k8s/boot-time.measure.py` stays repo-only and exits 1 with
  `"reason":"no cluster"`.
- Gate 3 adversarial suite stays in-container-only. `scripts/workspace-egress-adversarial-harness.mjs
  --run` exits 1 (refused) until the live guards are set, and must not report a passed isolation test
  from the host.
- Gate 4 JupyterHub generator reads `notebook_profile` and `ml_feature_manifest` and renders values
  plus one Kata pod per profile into `k8s/generated/` (gitignored). Without `DATABASE_URL` it exits 2 and
  writes nothing. Rendered config is not a running notebook: gate 4 still needs gate 3, a cluster and a
  JupyterHub release.
- Neither the guard nor the harness may claim live isolation passed.

In scope this session
- Read the actual repo artifacts once more, in the files that will be changed.
- Start from the current guard and current gate-2 pod/policy/SA/runtime-class, not from the pasted
  rewrite.
- Update the guard so it genuinely checks the Kata pod that is in `k8s/` now.
- Add the repo-only gate-1, gate-3, and gate-4 artifacts needed to complete the W19 picture.
- Wire the new guards into CI and the pre-push hook where that is already the repo pattern.
- Update the canonical docs to reflect what is actually in the repo after this session.
- Validate by running the real commands from the repo root.

Out of scope / not claimed
- No Kubernetes cluster, no Kata runtime confirmation, no boot-time number.
- No gate closure on intent; no "air-gapped" claim.
- No Terraform apply, no helm install, no DB provisioning.

Files expected to change
- `scripts/guard-k8s-isolation.mjs`
- `k8s/workspace-untrusted-pod.yaml`
- `k8s/runtime-class.yaml`
- `k8s/networkpolicy-untrusted.yaml`
- `k8s/serviceaccount-workspace-untrusted.yaml`
- `k8s/boot-time.measure.py`
- new: `k8s/coder-template-workspace.tf`
- new: `docs/COMPUTE_PLANE_TARGET.md`
- new: `k8s/egress-blocklist.configmap.yaml`
- new: `k8s/cilium-fqdn-policy.example.yaml`
- new: `scripts/workspace-egress-adversarial-harness.mjs`
- new: `docs/CNI_VERIFICATION.md`
- new: `k8s/jupyterhub-values.yaml`
- new: `k8s/notebook-pod-untrusted.yaml`
- new: `scripts/generate-jupyterhub-values.mjs`
- new: `docs/NOTEBOOK_TIER.md`
- `docs/W19_TO_DO.md`
- `docs/GAPS.md`
- `docs/TESTING.md`
- `docs/ARCHITECTURE.md`
- `docs/SECURITY.md`
- `docs/IMPLEMENTATION_PLAN.md`
- `k8s/README.md`
- `.github/workflows/ci.yml`
- `.githooks/pre-push`

Validation commands
- `node --check scripts/guard-k8s-isolation.mjs`
- `node scripts/guard-k8s-isolation.mjs`
- `node --check scripts/workspace-egress-adversarial-harness.mjs`
- `node scripts/workspace-egress-adversarial-harness.mjs --run`
- `node --check scripts/generate-jupyterhub-values.mjs`
- `node scripts/generate-jupyterhub-values.mjs`
- `python3 -m py_compile k8s/boot-time.measure.py`
- `python3 k8s/boot-time.measure.py`
- `node scripts/doc-canon-check.mjs`
- `bash .githooks/pre-push`

Order
1. Read again the files that will change, in the exact repo state I will edit.
2. Update the guard so it checks the Kata pod that exists.
3. Write the gate-1, gate-3, gate-4 repo artifacts.
4. Wire the new guards into CI and the pre-push hook.
5. Update the canonical docs to match the final repo state.
6. Run the validation commands above and report their real exits.

Current as-built state (2026-11-24)
- Guard: `node scripts/guard-k8s-isolation.mjs` exits 0 with no findings on the Kata pod
  (`k8s/workspace-untrusted-pod.yaml`); `node --check` passes.
- Harness: `python3 -m py_compile k8s/boot-time.measure.py` exits 0; `python3 k8s/boot-time.measure.py`
  exits 1 with `"reason":"no cluster"`.
- Adversarial harness stub: `node --check scripts/workspace-egress-adversarial-harness.mjs` passes;
  `node scripts/workspace-egress-adversarial-harness.mjs` exits 0 in prepare mode, and
  `node scripts/workspace-egress-adversarial-harness.mjs --run` exits 1 (live run refused).
- Notebook generator stub: `node --check scripts/generate-jupyterhub-values.mjs` passes;
  `node scripts/generate-jupyterhub-values.mjs` exits 2 with `"reason":"no database"`.
- Doc canon: `node scripts/doc-canon-check.mjs` exits 0.
- Pre-push hook: `bash .githooks/pre-push` exits 0 (no Kata pod staged in this run).
- New canonical docs: `docs/COMPUTE_PLANE_TARGET.md`, `docs/CNI_VERIFICATION.md`,
  `docs/NOTEBOOK_TIER.md`.
- New K8s artifacts: `k8s/coder-template-workspace.tf`,
  `k8s/egress-blocklist.configmap.yaml`, `k8s/cilium-fqdn-policy.example.yaml`,
  `k8s/jupyterhub-values.yaml`, `k8s/notebook-pod-untrusted.yaml`.
- Updated: `docs/W19_TO_DO.md`, `docs/GAPS.md`, `docs/TESTING.md`,
  `docs/IMPLEMENTATION_PLAN.md`, `k8s/README.md`.
- Not changed this session: CI and pre-push hook wiring (already referenced the guard before this
  session). No live cluster, no real Kata runtime confirmation, no boot-time number, no Jupyter pod.

What is still blocked
- Gate 2 live measurement: no Kubernetes cluster with Kata on this machine.
- Gate 3: gated on CRAN hand-over evidence (G-059, DEC-28) plus the cluster and CNI.
- Gate 4: gated on gate 3 and a provisioned Jupyter pod plus a database connection.
