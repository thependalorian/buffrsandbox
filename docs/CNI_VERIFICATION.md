---
status: canonical
owner: Security owner
last_reviewed: 2026-11-24
supersedes:
superseded_by:
---

# CNI verification for untrusted workspace egress (DEC-35, W19, G-059)

Authoritative notes for the gate-3 network control. The implementation plan lives in
`docs/IMPLEMENTATION_PLAN.md` W19 and the gap in `docs/GAPS.md` G-059 / G-083. This file is the
written control description; it is not applied and it does not create a cluster.

## Why this file exists

The Kata `RuntimeClass` isolates the guest, but a pod that can still reach the internet through a
raw socket or an un-ejected egress path is not the production boundary. Gate 3 is the network-layer
control that closes that gap. It only works if the CNI enforces `NetworkPolicy`. That is the first
thing to verify, because the rest of the control assumes it.

## Hard prerequisite: the CNI must enforce NetworkPolicy

- Acceptable: Cilium or Calico, with `NetworkPolicy` enforcement on. The repo ships a
  `networkpolicy-untrusted.yaml` and an example Cilium FQDN policy
  (`k8s/cilium-fqdn-policy.example.yaml`) because Cilium is the preferred CNI for FQDN
  allow-listing.
- Not acceptable: Flannel. Flannel does not enforce `NetworkPolicy`. If the cluster is using Flannel,
  the network gate is not met and the pod is still free to reach the internet.
- Verification is not by assumption. Verify the CNI is what it claims to be, and verify policy
  enforcement with a probe pod in the same namespace before trusting any namespace policy.

## What to verify, in order

1. Confirm the CNI name and version on the cluster. Record it.
2. Confirm `NetworkPolicy` enforcement is on for the sandbox namespace.
3. Confirm the default-deny policy in `k8s/networkpolicy-untrusted.yaml` is the active one for the
   untrusted namespace, and that it denies both Ingress and Egress by default.
4. Confirm DNS still resolves for the pod. DNS breaks first when egress is denied, so the DNS allow
   must be present from the start. The repo allows DNS through `kube-system` UDP and TCP 53 in the
   allow policy.
5. Confirm the egress-gateway path is the only allowed outbound path, and that the always-blocked
   destinations in `k8s/egress-blocklist.configmap.yaml` are not reachable by policy.
6. If Cilium is the CNI, confirm the FQDN allow-list example is the pattern used for partner-test
   host allow-listing, and that each allowed FQDN is a named decision, not a blanket allow.

## What is not in scope yet

- No cluster, no CNI installed, no policy applied, no probe run. This file is the written control
  description and the verification checklist, not a deployed control.
- The in-container adversarial probes (`scripts/workspace-egress-probes.mjs`, described by the
  prepare-only harness `scripts/workspace-egress-adversarial-harness.mjs`) are the proof that the
  control actually blocks what it claims to block. They are gated on the CRAN hand-over evidence
  (G-059, DEC-28) and on the cluster and CNI above. Until they run, this file is prose and the
  single-host Docker model stays prepare-only.

## Honest current state

- CNI: not verified, because there is no cluster.
- NetworkPolicy enforcement: not verified, because there is no cluster.
- Default-deny artifacts: written in `k8s/` and guarded by
  `scripts/guard-k8s-isolation.mjs`.
- Always-blocked blocklist: written in `k8s/egress-blocklist.configmap.yaml`.
- Cilium FQDN pattern: written as an example in `k8s/cilium-fqdn-policy.example.yaml`.
- Adversarial suite: written as two halves. The prepare-only harness
  `scripts/workspace-egress-adversarial-harness.mjs` exits 0 in prepare mode, exits 1 on `--run`
  (live run refused), and exits 2 when no Kata pod is found in `k8s/`. The probes themselves are
  `scripts/workspace-egress-probes.mjs`, which runs inside the pod, exits 2 without
  `WORKSPACE_EGRESS_ADVERSARIAL=1`, and exits 1 if any probe escapes. No probe has been run, so no
  exit code here is a live isolation result.

## How to update when a cluster exists

1. Run the verification steps above and record the cluster CNI, the enforcement result, and the probe result with dates.
2. Run the in-container probes inside the untrusted workspace pod, with the namespace policy applied:

   ```
   kubectl cp scripts/workspace-egress-probes.mjs \
     workspace-demo/workspace-untrusted-example:/tmp/workspace-egress-probes.mjs
   kubectl exec -n workspace-demo workspace-untrusted-example -- \
     env WORKSPACE_EGRESS_ADVERSARIAL=1 node /tmp/workspace-egress-probes.mjs
   ```

   Keep the JSON report and its exit code (0 all probes as expected, 1 a probe escaped). A probe that
   reports `ETIMEDOUT` was dropped rather than rejected; record which. `teardown-recorded` is always
   `host-side` and must be recorded after the pod is deleted.
3. Record the dated result in G-059 Evidence and the gate-3 row in
   `docs/IMPLEMENTATION_PLAN.md` W19, and update `docs/SECURITY.md` section 3 if the production
   control description needs it.
4. Keep this file aligned with the as-built CNI and the as-run result. Do not let the prose drift from
   the cluster.
