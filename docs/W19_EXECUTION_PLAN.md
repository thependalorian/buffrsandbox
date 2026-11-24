---
status: canonical
owner: Buffy
last_reviewed: 2026-11-23
---

# W19 execution plan (repo-shaped, DEC-35)

Goal: make the repo hold everything that can exist without a real Kubernetes+Kata cluster, a proven CRAN hand-over, and a connection to the dev database — and make the gate-2 guard actually validate the pod file that is in the repo now.

Honest ceilings in this session
- No live cluster on this machine. `k8s/boot-time.measure.py` stays repo-only and exits 1 with `"reason":"no cluster"`.
- Gate 3 adversarial suite stays in-container-only. `scripts/workspace-egress-adversarial-harness.mjs --run` must exit 2 outside a Kata pod.
- Gate 4 JupyterHub generator stays a stub until it can read `notebook_profile`/`ml_feature_manifest` from a real DB. Without `DATABASE_URL` it must exit 2 with `"reason":"no database"`.
- Neither the guard nor the harness may claim live isolation passed.

In scope this session
- Read the actual repo artifacts once more, in the files that will be changed.
- Start from the current guard and current gate-2 pod/policy/SA/runtime-class, not from the pasted rewrite.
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
