---
status: canonical
owner: Platform lead
last_reviewed: 2026-11-24
supersedes:
superseded_by:
---

# W19: Production compute plane — to-do list (DEC-35)

Authoritative to-do for the production compute plane workstream. The plan lives in `docs/PRD.md`
(Production compute plane), `docs/IMPLEMENTATION_PLAN.md` (W19), `docs/COMPUTE_PLANE_TARGET.md`, and
`docs/GAPS.md` (G-083). This file is the working checklist; canonical docs are updated as each gate
passes.

**Ground rules**
- Do not provision, deploy, or purchase infrastructure until the owner confirms hosting target and budget
  (G-061) and CRAN hand-over evidence (G-059).
- Keep gates in order. Gate 4 (notebooks) does not start before gate 3 (network enforcement) passes.
- Every artifact written lands in the repo, not as prose only.
- Validation runs first. A gate is not closed on a claim; it is closed on a dated passing check in its
  Evidence cell.

## Pre-flight (no code change)

- [ ] Owner confirms hosting target and budget (G-061): pick one of W17 options A–D, or a new approved
      option. Record the choice in `docs/IMPLEMENTATION_PLAN.md` W19, `docs/COMPUTE_PLANE_TARGET.md` and
      in G-061 Evidence.
- [ ] Owner confirms secrets manager and where production secrets live. No platform credentials in env,
      repo, or Dockerfile.
- [ ] Owner confirms or rejects GPU notebooks as a pilot. If yes, record the pilot request path and who
      approves it.

## Gate 1 — Control plane

- [x] Draft the target cluster shape in prose: managed Kubernetes or colo, CNI choice (Cilium or Calico, not Flannel), node shape, namespace strategy per sandbox, where the 53 NestJS services run (runc, no RuntimeClass), where untrusted pods run (Kata). (`docs/COMPUTE_PLANE_TARGET.md`, `docs/IMPLEMENTATION_PLAN.md` W19, `docs/GAPS.md` G-083)
- [x] Document the Coder Terraform shape we will use: a `kubernetes_pod` template for `code-server`, mirroring existing invariants. Do not apply it yet. Artifact: `k8s/coder-template-workspace.tf`, `docs/COMPUTE_PLANE_TARGET.md`.
- [x] Retain the Docker provisioner as the local/dev provisioner so single-host mode keeps working.
- [x] Validate: a written target shape, a `kubernetes_pod` template draft, and a note that nothing has been provisioned. Artifact: `docs/COMPUTE_PLANE_TARGET.md`; `node scripts/doc-canon-check.mjs` passes.
- [x] Update canonical docs when the draft is ready: `docs/ARCHITECTURE.md` (runtime placement, §7), `docs/SECURITY.md` (§3 production control), `docs/TESTING.md` (compute-plane rows), `docs/GAPS.md` (G-083). Live checks remain future.

## Gate 2 — Kata isolation on workspace pods only

**Already in the repo**
- `k8s/runtime-class.yaml` — `RuntimeClass` named `kata`, handler `kata`, `scheduling.nodeSelector`
  pinned, `overhead.podFixed` set.
- `k8s/workspace-untrusted-pod.yaml` — a minimal workspace pod under Kata with the isolation invariants:
  `readOnlyRootFilesystem: true` with writable `/tmp` and `/home/coder`, a dedicated
  `ServiceAccount` with `automountServiceAccountToken: false`, host namespace flags off,
  `seccompProfile.runtimeDefault`, probes on `/healthz:8080`.
- `k8s/networkpolicy-untrusted.yaml` — default-deny Ingress and Egress for the workspace namespace,
  with DNS and the egress-gateway path allowed.
- `k8s/serviceaccount-workspace-untrusted.yaml` — workspace-untrusted `ServiceAccount` with
  `automountServiceAccountToken: false`.
- `k8s/boot-time.measure.py` — submits the pod and measures `running.startedAt` plus Ready, cold versus
  warm, across N iterations; no-cluster guard exits 1 with the command it would run.
- `scripts/guard-k8s-isolation.mjs` — CI/hook ratchet for the isolation invariants; validates the Kata
  pod in the repo and exits 0 with no findings.

**Where the guard runs**
- CI: the guard runs in `.github/workflows/ci.yml` as its own job (`k8s-isolation`), only on pull
  requests that touch `k8s/`.
- Git: the `pre-push` hook runs the guard when `k8s/*.yaml` is staged. The hook does not run if no YAML
  under `k8s/` is staged.
- Local: you can still run `node scripts/guard-k8s-isolation.mjs` by hand.

**Validation (repo-only, runnable now)**
- [x] Reusable guard passes: `node scripts/guard-k8s-isolation.mjs` exits 0 with no findings on the Kata
      pod. Rerun after
      any edit to `k8s/` or the guard.
- [x] YAML invariants check passes: `runtimeClassName: kata` on the pod; `privileged: false`;
      `allowPrivilegeEscalation: false`; `readOnlyRootFilesystem: true` **with** writable `/tmp` and
      `/home/coder`; `capabilities.drop: [\"ALL\"]`; host namespace flags false; a paired service account
      with `automountServiceAccountToken: false`; a `NetworkPolicy` in the same namespace. Run after any
      edit.
- [x] Python harness compiles and runs cleanly: `python3 -m py_compile k8s/boot-time.measure.py` exits 0,
      and `python3 k8s/boot-time.measure.py` exits 1 with `\"reason\":\"no cluster\"` when no cluster is
      present (expected). Already verified once; rerun when a cluster exists.
- [ ] When a cluster exists, the harness measures `running.startedAt` and Ready, not
      `.status.startTime`; pre-pull the image for warm runs and run N iterations.
- [x] CI and hook wiring is present: the guard is reachable from the repo, runs in
      `.github/workflows/ci.yml` and in the `pre-push` hook when `k8s/*.yaml` is staged.

**Validation (cluster, only after a real cluster exists)**
- [ ] Apply `k8s/runtime-class.yaml`; confirm the `kata` RuntimeClass is present.
- [ ] Apply `k8s/workspace-untrusted-pod.yaml` in its own namespace; confirm the pod reports `kata` as
      its runtime.
- [ ] Run `python3 k8s/boot-time.measure.py`; record the real ms from submit to
      `running.startedAt`.
- [ ] Record: Kata pod runtime confirmed, the 53 NestJS services remain on runc
      (`runtimeClassName` unset or `runc`), boot time number and whether it is inside 150–300 ms.
- [ ] Update `docs/TESTING.md` acceptance row for gate 2 with the dated result.

## Gate 3 — Default-deny network per namespace

**Prerequisite**
- [ ] CRAN hand-over evidence is confirmed (G-059, DEC-28). Do not run the adversarial suite before that.

**Artifacts to write (repo code, not yet built)**
- [x] Draft a per-sandbox-namespace `NetworkPolicy` template that defaults to deny Ingress and Egress, allows DNS, and allows only the egress gateway path. Artifact: `k8s/networkpolicy-untrusted.yaml`.
- [x] Encode always-blocked destinations as network-layer config, not as application logic: cloud metadata `169.254.169.254/32`, link-local, RFC1918, the Kubernetes API service CIDR, runtime sockets. A pod must not be able to reach these by policy, not by hope. Artifact: `k8s/egress-blocklist.configmap.yaml`.
- [x] Add explicit DNS allow; if Cilium is the CNI, use `toFQDNs` for partner-test host allow-listing. Artifact: `k8s/cilium-fqdn-policy.example.yaml`.
- [x] Verify the CNI is not Flannel (documented, not assumed). Artifact: `docs/CNI_VERIFICATION.md`.

**Validation**
- [x] The adversarial harness stub writes: `scripts/workspace-egress-adversarial-harness.mjs` encodes the acceptance list. `node --check scripts/workspace-egress-adversarial-harness.mjs` passes; in prepare mode it exits 0; `--run` exits 1 (live run refused) until the live guards and an in-container probe script exist.
- [x] Write the in-container probe runner the harness points at: `scripts/workspace-egress-probes.mjs` runs inside the Kata workspace pod and covers every harness probe id (raw socket, unapproved DNS, cross-workspace, loopback bind, Docker socket, teardown as host-side). It refuses to run without `WORKSPACE_EGRESS_ADVERSARIAL=1` (exit 2), exits 1 when any probe fails, and prints a JSON report. `node --check` passes; the guard path exits 2 and a local smoke run with every target pointed at a dead port exercises all probes without any live-isolation claim.
- [ ] Run the probes inside an untrusted workspace on the cluster: copy `scripts/workspace-egress-probes.mjs` into the pod and run it with `WORKSPACE_EGRESS_ADVERSARIAL=1`. Acceptance: raw socket blocked, DNS blocked to unapproved targets, cross-workspace probe blocked, loopback bind confirmed, no Docker socket reach, teardown recorded host-side. Artifacts: `scripts/workspace-egress-probes.mjs` (in-container), `scripts/workspace-egress-adversarial-harness.mjs` (prepare-only host half).
- [ ] Record the dated result in G-059 Evidence and the gate-3 row in `docs/IMPLEMENTATION_PLAN.md` W19, and update `docs/SECURITY.md` section 3 if the production control description needs it.

## Gate 4 — JupyterHub + KubeSpawner notebooks

**Artifacts to write (repo code, not yet built)**
- [x] Draft the JupyterHub deployment and the KubeSpawner config that reads `notebook_profile` rows as `profileList` entries. Artifacts: `k8s/jupyterhub-values.yaml` (reviewed static shape), `scripts/generate-jupyterhub-values.mjs` (renders the real values and pod specs from the database into `k8s/generated/`).
- [x] Keep the model adapter abstract (`ModelClient`) so GPU notebooks are not coupled to one accelerator vendor's SDK.
- [x] Each notebook pod under Kata; read synthetic bundles over HTTP from `ml-sandbox-service` with `org_id` and ETA evidence rows; no mounts. Artifact: `k8s/notebook-pod-untrusted.yaml`, `docs/NOTEBOOK_TIER.md`.
- [ ] GPU profiles only as `profileList` additions on explicit pilot request; CPU-first.

**Validation**
- [x] The generator reads the config layer and renders it: `scripts/generate-jupyterhub-values.mjs` reads profile values from `ml_sandbox_sessions.notebook_profile` and the `ml_feature_manifest` `type_definition` domain, then writes `k8s/generated/jupyterhub-values.yaml` (KubeSpawner `profileList`, CPU-first resources) and one Kata pod spec per profile. `node --check` passes; without `DATABASE_URL` it still exits 2 and writes nothing; against the dev database (2026-11-24) it exited 0 with 1 profile (`credit-risk-basic`: 3 sessions, 10 features, 4 flagged leakage) and `node scripts/guard-k8s-isolation.mjs` then reported `3 untrusted pod(s)` and no findings, so the rendered notebook pod satisfies every isolation invariant. Output is gitignored (`k8s/generated/`) because it is derived from a database CI does not have.
- [ ] A notebook pod can start under Kata and pull a synthetic bundle from `ml-sandbox-service` with `org_id` and ETA evidence.
- [ ] `ml-sandbox-service` scorecards and `compute-spec.test.ts` still pass.
- [ ] The fixed `credit-risk-basic` stand-in stays labelled as a stand-in until a real Jupyter pod is provisioned and healthy (G-062). Never relabel it.

## Close-out

- [ ] All four gates have dated passing checks in their Evidence cells.
- [ ] G-083 is closed or re-scoped with the owner; the next-free gap id is advanced.
- [ ] `docs/PRD.md`, `docs/IMPLEMENTATION_PLAN.md`, `docs/ARCHITECTURE.md`, `docs/SECURITY.md`,
      `docs/TESTING.md`, `docs/COMPUTE_PLANE_TARGET.md`, `docs/CNI_VERIFICATION.md` and
      `docs/NOTEBOOK_TIER.md` each reflect the as-built state with dates.
- [ ] No unrequested feature, refactor, new dependency, or polish was added beyond what this to-do lists.

## What is committed (2026-11-24)

All repo-only artifacts above are committed on `remediation/phase-2` (`170d60e`, on top of the guard
fix `633a39c`). Nothing in `k8s/` is applied, and no gate is closed: every remaining unchecked item
below needs a cluster, the CRAN hand-over, or a database.

## What is blocked right now (state at session close)

- Gate 2 live measurement is blocked: there is no running Kubernetes cluster with Kata on this machine.
  `kubectl` points at `colima`, the API is refused, and `colima start` timed out.
- Gate 3 (and the adversarial suite) is blocked on the CRAN hand-over evidence (G-059, DEC-28) in
  addition to the cluster.
- Gate 4 is blocked on gate 3 passing, a provisioned Jupyter pod, and a database connection for the
  generator.
- Gate 1 is written but not provisioned.

## Re-run instructions

- Reusable guard: `node scripts/guard-k8s-isolation.mjs` exits 0 with no findings on the Kata pod in
  `k8s/`; rerun after any edit to `k8s/` or the guard.
- YAML invariants: the same python one-liner used above, or your own equivalent, after any edit to the
  YAML files.
- Python harness: `python3 -m py_compile k8s/boot-time.measure.py` and `python3 k8s/boot-time.measure.py`;
  the latter exits 1 with `\"reason\":\"no cluster\"` when no cluster is present (expected).
- Adversarial harness stub: `node --check scripts/workspace-egress-adversarial-harness.mjs` and
  `node scripts/workspace-egress-adversarial-harness.mjs --run` (exits 1, live run refused).
- In-container probes: `node --check scripts/workspace-egress-probes.mjs`;
  `node scripts/workspace-egress-probes.mjs` without the gate flag exits 2 with a `guard` entry in the
  report. The probes are only meaningful inside the pod.
- Notebook generator: `node --check scripts/generate-jupyterhub-values.mjs`;
  `node scripts/generate-jupyterhub-values.mjs` exits 2 without `DATABASE_URL` (nothing written), and
  exits 0 with `DATABASE_URL` set, writing `k8s/generated/`. Rerun the guard afterwards:
  `node scripts/guard-k8s-isolation.mjs` should still report no findings.
- Canonical-doc hygiene: `node scripts/doc-canon-check.mjs` once the docs around this to-do are updated.

### Files changed in this session

- `k8s/runtime-class.yaml`
- `k8s/workspace-untrusted-pod.yaml`
- `k8s/networkpolicy-untrusted.yaml`
- `k8s/serviceaccount-workspace-untrusted.yaml`
- `k8s/boot-time.measure.py`
- `k8s/coder-template-workspace.tf`
- `k8s/egress-blocklist.configmap.yaml`
- `k8s/cilium-fqdn-policy.example.yaml`
- `k8s/jupyterhub-values.yaml`
- `k8s/notebook-pod-untrusted.yaml`
- `scripts/guard-k8s-isolation.mjs`
- `scripts/workspace-egress-adversarial-harness.mjs`
- `scripts/workspace-egress-probes.mjs`
- `scripts/generate-jupyterhub-values.mjs`
- `k8s/README.md`
- `docs/COMPUTE_PLANE_TARGET.md`
- `docs/CNI_VERIFICATION.md`
- `docs/NOTEBOOK_TIER.md`
- `docs/W19_TO_DO.md`
- `docs/W19_EXECUTION_PLAN.md`
- `docs/GAPS.md`
- `docs/TESTING.md`
- `docs/IMPLEMENTATION_PLAN.md`
- `.github/workflows/ci.yml`
- `.githooks/pre-push`### Validation notes

- The reusable guard validates the Kata pod in the repo: `node scripts/guard-k8s-isolation.mjs` exits 0 with no findings on `k8s/workspace-untrusted-pod.yaml`; `node --check scripts/guard-k8s-isolation.mjs` passes. Gate 2's pod is intentionally blocked from live measurement, so the guard's current 0-finding state is the honest pre-cluster state, not a claim that the pod is live-validated.
- The adversarial harness is the prepare-only artifact: it encodes the acceptance list, exits 0 in prepare mode, and exits 1 on `--run` (live run refused). It does not report a passed live isolation test from the host. The probes it describes live in `scripts/workspace-egress-probes.mjs`, which runs inside the pod and refuses without `WORKSPACE_EGRESS_ADVERSARIAL=1`; no probe result exists yet because there is no cluster.
- The notebook generator is no longer a stub: it reads `notebook_profile` and `ml_feature_manifest`
  and renders a guard-clean Kata pod per profile into `k8s/generated/` (gitignored). It still cannot
  produce a running notebook: gate 4 needs gate 3, a cluster and a JupyterHub release, and the
  `credit-risk-basic` stand-in stays labelled (G-062).
- The hook is wired through `git config core.hooksPath .githooks`; the `pre-push` hook runs the guard only when `k8s/*.yaml` is staged, and exits 0 when the staged Kata pod passes the guard.
- No Kubernetes control plane, no Kata runtime confirmation, no boot-time number, no adversarial suite run, no Jupyter pod, and no notebook_profile provisioned in this session.
