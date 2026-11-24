---
status: canonical
owner: Platform lead
last_reviewed: 2026-11-24
supersedes:
superseded_by:
---

# Notebook tier (DEC-35, W19 gate 4)

Authoritative description of the notebook tier for untrusted innovator compute. The
implementation plan lives in `docs/IMPLEMENTATION_PLAN.md` W19 and the gap in
`docs/GAPS.md` G-083. This file is the written tier description; it is not a deployed
notebook stack and nothing here has been provisioned.

## Purpose

Notebooks are untrusted innovator compute. Like workspace IDE/VDI pods, they run under the
Kata `RuntimeClass`, in their own sandbox namespace, with the same isolation invariants the
repo already encodes for workspace pods. The difference is the user-facing shape: a
JupyterLab notebook instead of `code-server`.

## What the tier is

- **Provider:** JupyterHub + KubeSpawner. The control plane is the trusted service; the
  notebook pods are the untrusted compute.
- **Config layer:** the `notebook_profile` column on `ml_sandbox_sessions` (there is no separate
  profile table) and the `ml_feature_manifest` `type_definition` domain drive the tier. The generator
  in `scripts/generate-jupyterhub-values.mjs` reads both and renders KubeSpawner `profileList` entries
  plus one Kata pod spec per profile into `k8s/generated/` (gitignored, because the output depends on
  a database CI does not have). The reviewed static shape is `k8s/jupyterhub-values.yaml`; the
  reviewed pod draft is `k8s/notebook-pod-untrusted.yaml`.
- **Data access:** each notebook pod reads synthetic bundles over HTTP from
  `ml-sandbox-service`, carrying `org_id`, and writes an ETA evidence row. No mounts carry
  platform data into the pod. The pod's writable storage is `emptyDir` only (`/tmp` and
  `/home/jovyan`).
- **Isolation:** notebook pods satisfy the same guard invariants as workspace pods (see
  `scripts/guard-k8s-isolation.mjs`). The draft pod in `k8s/notebook-pod-untrusted.yaml`
  is the shape the generator must reproduce, including Kata, the dedicated service account,
  the blocklist namespace policy, and the writable emptyDir mounts.
- **Egress:** the same namespace NetworkPolicy as workspace pods
  (`k8s/networkpolicy-untrusted.yaml`). A notebook that needs an allowed external host uses
  the same Cilium FQDN example pattern in `k8s/cilium-fqdn-policy.example.yaml`, with a
  named reason and review date.

## What is CPU-first

- CPU profiles are the default. A notebook pod is provisioned with CPU-only resources until a
  pilot is approved.
- GPU profiles are only added as `profileList` additions on explicit pilot request. They are
  not the default, and they are not hidden behind a teaser flag. Each GPU profile is a named
  decision, with the pilot request path and the approver recorded.
- The model adapter is kept abstract (`ModelClient`) so GPU notebooks are not coupled to one
  accelerator vendor's SDK.

## What is not in scope yet

- No JupyterHub component exists in the repo.
- No `notebook_profile` row is wired to a running pod: the generator renders a pod spec per profile,
  but JupyterHub has never created one.
- No notebook pod has been run.
- The fixed `credit-risk-basic` stand-in stays labelled as a stand-in until a real Jupyter
  pod is provisioned and healthy (G-062). Never relabel it.

## Validation (repo-only, runnable now)

- Read the draft artifacts: `k8s/notebook-pod-untrusted.yaml`,
  `k8s/jupyterhub-values.yaml`, `scripts/generate-jupyterhub-values.mjs`.
- Run the generator without a database: `node scripts/generate-jupyterhub-values.mjs` exits 2 and
  writes nothing.
- Run it with `DATABASE_URL` set: it exits 0 and writes `k8s/generated/jupyterhub-values.yaml` plus one
  pod per profile (2026-11-24 against the dev database: one profile, `credit-risk-basic`).
- Run `node scripts/guard-k8s-isolation.mjs` afterwards. It validates every Kata pod under `k8s/`,
  including the rendered ones, so a guard pass is real evidence that the generated spec satisfies the
  isolation invariants (2026-11-24: 3 untrusted pods, no findings). The reviewed draft pod carries the
  same shape.
- Run `node scripts/doc-canon-check.mjs` once the docs around this tier are updated.

## Validation (only after a cluster, the generator, and a notebook pod exist)

- Render a notebook pod from the generator for a `notebook_profile` row.
- Run `node scripts/guard-k8s-isolation.mjs` against the rendered notebook pod. Expected: exit 0 with no findings.
- Apply the notebook pod under Kata in its own namespace, and confirm the Kata runtime.
- Confirm the pod reads a synthetic bundle from `ml-sandbox-service` with `org_id` and writes an ETA evidence row, with no mounts.
- Record the dated result in G-083 Evidence and the gate-4 row in `docs/IMPLEMENTATION_PLAN.md` W19, and update `docs/TESTING.md` and `docs/SECURITY.md` if the notebook control description needs it.

## Honest current state

- Tier description: written (this file).
- Draft pod and values: written (`k8s/notebook-pod-untrusted.yaml`,
  `k8s/jupyterhub-values.yaml`).
- Generator: reads the database and renders values plus pod specs (`scripts/generate-jupyterhub-values.mjs`).
  Without `DATABASE_URL` it exits 2 and writes nothing. Rendered output is gitignored and is
  configuration only.
- Cluster: none.
- Notebook pod: none.
- Stand-in: still a stand-in (G-062).

## How to close the gate

1. Stand up the Kubernetes control plane with Cilium or Calico (gate 1).
2. Confirm Kata on workspace pods (gate 2, with the live boot-time measurement).
3. Apply the namespace default-deny policy and run the in-container adversarial suite
   (gate 3, gated on CRAN hand-over evidence G-059, DEC-28).
4. Run a generated notebook pod under Kata, confirm it pulls a synthetic bundle from
   `ml-sandbox-service` with `org_id` and writes an ETA evidence row, and record the dated result.
   Only then close gate 4. The generator and guard half of this step is done (2026-11-24); the
   cluster half is not, and gate 4 may not start before gate 3 passes.
