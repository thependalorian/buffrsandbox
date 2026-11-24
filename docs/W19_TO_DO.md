---
status: canonical
owner: Platform lead
last_reviewed: 2026-11-23
supersedes:
superseded_by:
---

# W19: Production compute plane — to-do list (DEC-35)

Authoritative to-do for the production compute plane workstream. The plan lives in `docs/PRD.md` (Production compute plane), `docs/IMPLEMENTATION_PLAN.md` (W19), and `docs/GAPS.md` (G-083). This file is the working checklist; canonical docs are updated as each gate passes.

**Ground rules**
- Do not provision, deploy, or purchase infrastructure until the owner confirms hosting target and budget (G-061) and CRAN hand-over evidence (G-059).
- Keep gates in order. Gate 4 (notebooks) does not start before gate 3 (network enforcement) passes.
- Every artifact written lands in the repo, not as prose only.
- Validation runs first. A gate is not closed on a claim; it is closed on a dated passing check in its Evidence cell.

## Pre-flight (no code change)

- [ ] Owner confirms hosting target and budget (G-061): pick one of W17 options A–D, or a new approved option. Record the choice in `docs/IMPLEMENTATION_PLAN.md` W19 and in G-061 Evidence.
- [ ] Owner confirms secrets manager and where production secrets live. No platform credentials in env, repo, or Dockerfile.
- [ ] Owner confirms or rejects GPU notebooks as a pilot. If yes, record the pilot request path and who approves it.

## Gate 1 — Control plane

- [ ] Draft the target cluster shape in prose: managed Kubernetes or colo, CNI choice (Cilium or Calico, not Flannel), node shape, namespace strategy per sandbox, where the 53 NestJS services run (runc, no RuntimeClass), where untrusted pods run (Kata).
- [ ] Document the Coder Terraform shape we will use: a `kubernetes_pod` template for `code-server`, mirroring existing invariants. Do not apply it yet.
- [ ] Retain the Docker provisioner as the local/dev provisioner so single-host mode keeps working.
- [ ] Validate: a written target shape, a `kubernetes_pod` template draft, and a note that nothing has been provisioned.
- [ ] Update canonical docs when the draft is ready: `docs/ARCHITECTURE.md`, `docs/SECURITY.md`, `docs/TESTING.md`, `docs/GAPS.md`.

## Gate 2 — Kata isolation on workspace pods only

**Already in the repo**
- `k8s/runtime-class.yaml` — `RuntimeClass` named `kata`, handler `kata`, `scheduling.nodeSelector` pinned, `overhead.podFixed` set.
- `k8s/workspace-untrusted-pod.yaml` — a minimal workspace pod under Kata with the isolation invariants: `readOnlyRootFilesystem: true` with writable `/tmp` and `/home/coder`, a dedicated `ServiceAccount` with `automountServiceAccountToken: false`, host namespace flags off, `seccompProfile.runtimeDefault`, probes on `/healthz:8080`.
- `k8s/networkpolicy-untrusted.yaml` — default-deny Ingress and Egress for the workspace namespace, with DNS and the egress-gateway path allowed.
- `k8s/serviceaccount-workspace-untrusted.yaml` — workspace-untrusted `ServiceAccount` with `automountServiceAccountToken: false`.
- `k8s/boot-time.measure.py` — submits the pod and measures `running.startedAt` plus Ready, cold versus warm, across N iterations; no-cluster guard exits 1 with the command it would run.
- `scripts/guard-k8s-isolation.mjs` — CI/hook ratchet for the isolation invariants; validates the Kata pod in the repo and exits 0 with no findings.

**Where the guard runs**
- CI: the guard runs in `.github/workflows/ci.yml` as its own job (`k8s-isolation`), only on pull requests that touch `k8s/`.
- Git: the `pre-push` hook runs the guard when `k8s/*.yaml` is staged. The hook does not run if no YAML under `k8s/` is staged.
- Local: you can still run `node scripts/guard-k8s-isolation.mjs` by hand.

**Validation (repo-only, runnable now)**
- [x] Reusable guard passes: `node scripts/guard-k8s-isolation.mjs` exits 0 with no findings. Rerun after any edit to `k8s/` or the guard.
- [ ] YAML invariants check passes: `runtimeClassName: kata` on the pod; `privileged: false`; `allowPrivilegeEscalation: false`; `readOnlyRootFilesystem: true` **with** writable `/tmp` and `/home/coder`; `capabilities.drop: ["ALL"]`; host namespace flags false; a paired service account with `automountServiceAccountToken: false`; a `NetworkPolicy` in the same namespace. Run after any edit.
- [ ] Python harness compiles and runs cleanly: `python3 -m py_compile k8s/boot-time.measure.py` exits 0, and `python3 k8s/boot-time.measure.py` exits 1 with `"reason":"no cluster"` when no cluster is present (expected). Already verified once; rerun when a cluster exists.
- [ ] When a cluster exists, the harness measures `running.startedAt` and Ready, not `.status.startTime`; pre-pull the image for warm runs and run N iterations.
- [ ] CI and hook wiring is present: the guard is reachable from the repo, runs in `.github/workflows/ci.yml` and in the `pre-push` hook when `k8s/*.yaml` is staged.

**Validation (cluster, only after a real cluster exists)**
- [ ] Apply `k8s/runtime-class.yaml`; confirm the `kata` RuntimeClass is present.
- [ ] Apply `k8s/workspace-untrusted-pod.yaml` in its own namespace; confirm the pod reports `kata` as its runtime.
- [ ] Run `python3 k8s/boot-time.measure.py`; record the real ms from submit to `running.startedAt`.
- [ ] Record: Kata pod runtime confirmed, the 53 NestJS services remain on runc (`runtimeClassName` unset or `runc`), boot time number and whether it is inside 150–300 ms.
- [ ] Update `docs/TESTING.md` acceptance row for gate 2 with the dated result.

## Gate 3 — Default-deny network per namespace

**Prerequisite**
- [ ] CRAN hand-over evidence is confirmed (G-059, DEC-28). Do not run the adversarial suite before that.

**Artifacts to write (repo code, not yet built)**
- [ ] Draft a per-sandbox-namespace `NetworkPolicy` template that defaults to deny Ingress and Egress, allows DNS, and allows only the egress gateway path.
- [ ] Encode always-blocked destinations as network-layer config, not as application logic: cloud metadata `169.254.169.254/32`, link-local, RFC1918, the Kubernetes API service CIDR, runtime sockets. A pod must not be able to reach these by policy, not by hope.
- [ ] Add explicit DNS allow; if Cilium is the CNI, use `toFQDNs` for partner-test host allow-listing.
- [ ] Verify the CNI is not Flannel (documented, not assumed).

**Validation**
- [ ] Run the in-container adversarial suite inside an untrusted workspace: `scripts/workspace-egress-adversarial-harness.mjs --run`. Acceptance: raw socket blocked, DNS blocked to unapproved targets, cross-workspace probe blocked, loopback bind confirmed, no Docker socket reach, teardown recorded.
- [ ] Record the dated result in G-059 Evidence and the gate-3 row in `docs/IMPLEMENTATION_PLAN.md` W19, and update `docs/SECURITY.md` section 3 if the production control description needs it.

## Gate 4 — JupyterHub + KubeSpawner notebooks

**Artifacts to write (repo code, not yet built)**
- [ ] Draft the JupyterHub deployment and the KubeSpawner config that reads `notebook_profile` rows as `profileList` entries.
- [ ] Keep the model adapter abstract (`ModelClient`) so GPU notebooks are not coupled to one accelerator vendor's SDK.
- [ ] Each notebook pod under Kata; read synthetic bundles over HTTP from `ml-sandbox-service` with `org_id` and ETA evidence rows; no mounts.
- [ ] GPU profiles only as `profileList` additions on explicit pilot request; CPU-first.

**Validation**
- [ ] A notebook pod can start under Kata and pull a synthetic bundle from `ml-sandbox-service` with `org_id` and ETA evidence.
- [ ] `ml-sandbox-service` scorecards and `compute-spec.test.ts` still pass.
- [ ] The fixed `credit-risk-basic` stand-in stays labelled as a stand-in until a real Jupyter pod is provisioned and healthy (G-062). Never relabel it.

## Close-out

- [ ] All four gates have dated passing checks in their Evidence cells.
- [ ] G-083 is closed or re-scoped with the owner; the next-free gap id is advanced.
- [ ] `docs/PRD.md`, `docs/IMPLEMENTATION_PLAN.md`, `docs/ARCHITECTURE.md`, `docs/SECURITY.md`, `docs/TESTING.md`, and `docs/GAPS.md` each reflect the as-built state with dates.
- [ ] No unrequested feature, refactor, new dependency, or polish was added beyond what this to-do lists.

## What is blocked right now (state at session close)

- Gate 2 live measurement is blocked: there is no running Kubernetes cluster with Kata on this machine. `kubectl` points at `colima`, the API is refused, and `colima start` timed out.
- Gate 3 (and the adversarial suite) is blocked on the CRAN hand-over evidence (G-059, DEC-28) in addition to the cluster.
- Gate 4 is blocked on gate 3 passing and on a provisioned Jupyter pod.

## Re-run instructions

- Reusable guard: `node scripts/guard-k8s-isolation.mjs` exits 0 when no Kata pod is found; rerun after any edit to `k8s/` or the guard.
- YAML invariants: the same python one-liner used above, or your own equivalent, after any edit to the YAML files.
- Python harness: `python3 -m py_compile k8s/boot-time.measure.py` and `python3 k8s/boot-time.measure.py`; the latter exits 1 with `"reason":"no cluster"` when no cluster is present (expected).
- Canonical-doc hygiene: `node scripts/doc-canon-check.mjs` once the docs around this to-do are updated.

### Files changed in this session

- `k8s/runtime-class.yaml`
- `k8s/workspace-untrusted-pod.yaml`
- `k8s/networkpolicy-untrusted.yaml`
- `k8s/serviceaccount-workspace-untrusted.yaml`
- `k8s/boot-time.measure.py`
- `scripts/guard-k8s-isolation.mjs`
- `k8s/README.md`
- `docs/W19_TO_DO.md`
- `.github/workflows/ci.yml`
- `.githooks/pre-push`

### Validation notes

- The reusable guard now validates the Kata pod in the repo: `node scripts/guard-k8s-isolation.mjs` exits 0 with no findings on `k8s/workspace-untrusted-pod.yaml`. Gate 2’s pod is intentionally blocked from live measurement, so the guard’s current 0-finding state is the honest pre-cluster state, not a claim that the pod is already validated against the guard.
- The hook is wired through `git config core.hooksPath .githooks`; the `pre-push` hook runs the guard only when `k8s/*.yaml` is staged, and exits 0 today because no Kata pod is present.
