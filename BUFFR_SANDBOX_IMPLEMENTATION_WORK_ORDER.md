---
status: reference
owner: Platform lead
last_reviewed: 2026-12-14
supersedes:
superseded_by:
---

# BUFFR SANDBOX — PRODUCTION COMPUTE PLANE IMPLEMENTATION WORK ORDER

**Status:** Implementation specification; not a deployment record  
**Prepared:** 14 December 2026  
**Basis:** `Pasted text(10).txt` — DEC-35 / W19 / G-083 compute-plane target  
**Audience:** Platform engineering, application engineering, security, QA, infrastructure owner  
**Change rule:** Preserve approved architecture decisions. Any change to isolation boundary, runtime, network path, credential model, or gate order requires an explicit architecture decision and a recorded reason.

---

## 1. Mission and definition of done

Build one Buffr Sandbox compute plane that can host the existing platform services while placing all untrusted participant execution into strongly isolated workloads.

The required architecture is:

1. The existing 53 NestJS platform services continue to run as ordinary Kubernetes workloads on the default `runc` runtime. Do not add `runtimeClassName` to those services as part of this work.
2. Untrusted developer workspaces and notebook servers run on Kata Containers through a Kata `RuntimeClass` and Kata-capable worker nodes.
3. A sandbox namespace is the tenant/institution isolation boundary. Participants receive separate workspace/notebook pods inside the relevant institution sandbox namespace; do not create a namespace for every participant by default.
4. Coder v2 is the workspace lifecycle/IDE control plane, with `code-server` as the browser IDE entry point. JupyterHub + KubeSpawner is the notebook control plane, with JupyterLab as the notebook entry point.
5. Every untrusted namespace starts with default-deny ingress and egress. Workload egress is restricted to specifically required internal services and a controlled HTTP(S) egress proxy. Workloads must not receive unrestricted direct Internet access.
6. FQDN allow-listing is enforced at the controlled egress path, not assumed to exist in standard Kubernetes `NetworkPolicy`.
7. Workspace and notebook pods receive no Kubernetes API token, kubeconfig, cloud credentials, database credentials, platform-admin tokens, or long-lived shared secrets.
8. Keep the Docker provisioner as the local/development fallback. Production must fail closed if Kata is unavailable; never silently downgrade an untrusted workload to `runc`.
9. Every gate closes only when a dated, reproducible validation result is recorded. Documentation or a successful static check is not evidence that a live cluster control works.

### Acceptance statement

Buffr Sandbox is ready for production use only when an authenticated participant can request an approved workspace or notebook profile; the API maps the request to the correct institution namespace; the pod starts on Kata; the participant reaches the service only through the approved front door; prohibited network paths and cross-tenant access are demonstrably blocked; lifecycle, audit, cost and cleanup paths work; and the evidence is recorded against the relevant gate.

---

## 2. What is already decided, and what is not

### 2.1 Decisions inherited from the supplied target

| Area | Required decision |
|---|---|
| Existing platform services | 53 NestJS services remain ordinary `runc` pods. |
| Untrusted compute | Kata Containers, selected through Kubernetes `RuntimeClass`. |
| Local/development | Retain Docker provisioner fallback. |
| Tenant boundary | Institution sandbox namespace, not a namespace per participant. |
| Workspace interface | Coder v2 + `code-server`. |
| Notebook interface | JupyterHub + KubeSpawner + JupyterLab. |
| Network | Per-namespace default deny; DNS and approved egress path only. |
| Partner test destinations | Named FQDNs, with reason and review date; no pod-to-Internet fallback. |
| Notebook data | HTTP through `ml-sandbox-service`, scoped by `org_id` and the relevant ETA evidence row; no direct database mount or database credential in the notebook pod. |
| Notebook profiles | Read `notebook_profile` from `ml_sandbox_sessions`; use `ml_feature_manifest` / `type_definition` domain data to construct the allowed profile/feature manifest. |
| Notebook storage | Writable `emptyDir` only in the stated target. |
| GPU | CPU-first; GPU profiles require an explicit pilot decision. |
| Model provider | Keep the model adapter abstract (`ModelClient`). |
| Gate order | Gate 1 → Gate 2 → Gate 3 → Gate 4. Gate 4 cannot precede verified Gate 3. |

### 2.2 Owner-blocked decisions — do not guess these

These are pre-flight decisions, not engineering assumptions:

- **G-061 — hosting target and budget:** owner confirms where the production control plane and Kata workers will run, and approves the spend.
- **G-059 / DEC-28 — CRAN hand-over evidence:** required before live Gate 3 adversarial testing and policy enforcement sign-off.
- **Secrets manager:** owner selects the production secrets system and its access model. Do not put a production secret in a ConfigMap, Terraform state, Git, or workspace environment as a workaround.
- **GPU notebook pilot:** default is disabled. Do not add GPU node pools, drivers, device plugins, or GPU profiles without approval.
- **CNI choice:** select a policy-enforcing CNI. The target accepts Cilium or Calico and rejects Flannel. Because FQDN policy is part of this design, Cilium is the reference implementation in this work order. If Calico is selected, provide a separate FQDN enforcement design (normally an application proxy plus firewall); standard Kubernetes NetworkPolicy is not an FQDN policy engine.
- **Coder control-plane location and addresses:** specify whether Coder is inside the cluster and identify its service/port, or specify its stable external endpoint and the exact allowed connection path. Do not leave this implicit in egress policy.
- **Notebook tenancy model:** decide whether JupyterHub is deployed per institution namespace or whether a trusted central controller provisions to tenant namespaces using narrowly scoped per-tenant permissions. Do not give one shared Hub unrestricted cluster-wide workload permissions by default.

### 2.3 RuntimeClass naming correction to resolve before applying YAML

The supplied target describes a `RuntimeClass` named `kata`. Current Kata Deploy documentation creates named classes for enabled shims; the general-purpose example is `kata-qemu-runtime-rs`. Do not assume that a resource named `kata` maps to an installed runtime handler.

Implementation rule:

1. Install/inspect the selected Kata Deploy chart in the approved cluster.
2. Record the exact RuntimeClass names and handler values created by the pinned chart version.
3. Use the installed RuntimeClass name in every workspace and notebook pod. The examples below use `kata-qemu-runtime-rs` as a reference name; replace it only with the exact class verified in the cluster.
4. Do not overwrite a chart-managed RuntimeClass with a hand-written manifest. If Buffr requires a stable alias named `kata`, create and test that alias as a separate decision, with the exact handler and node selector from the installed runtime.
5. Record and calibrate `overhead.podFixed` against measured Kata node usage. Do not guess production CPU or memory overhead.

---

## 3. Target architecture and traffic flows

### 3.1 Control plane versus untrusted data plane

**Trusted control plane** (separate platform namespaces):

- API gateway and the existing NestJS services.
- `ml-sandbox-service` and the sandbox provisioning/controller logic.
- Coder server and its provisioner(s).
- JupyterHub control plane, or the approved per-institution Hub deployment.
- Secrets integration, audit/event pipeline, metrics, logs and policy controller.
- HTTP egress proxy/gateway.

**Untrusted execution plane** (institution sandbox namespaces):

- One Kata workspace pod per participant workspace, provisioned by Coder.
- One Kata notebook pod per participant notebook session, provisioned by KubeSpawner.
- No privileged sidecars, platform database, Kubernetes API token, node mounts, host networking or shared platform credentials.

The same Kubernetes control plane may host both trusted and untrusted workloads, but they must not share a runtime or permission boundary merely because they share a cluster.

### 3.2 Workspace lifecycle

1. Participant authenticates to Buffr Sandbox.
2. Backend derives the participant and `org_id` from the authenticated identity/session. The client must not be trusted to select another tenant by submitting an arbitrary `org_id`.
3. Backend validates the requested workspace profile against a server-side allow-list.
4. Provisioning controller verifies that the institution sandbox namespace exists and is ready: restricted Pod Security Admission labels, quota/limits, default-deny policies, approved CNI policy and required internal service rules are already applied.
5. Controller requests a Coder workspace using an approved template/profile and tenant namespace mapping.
6. Coder provisioner creates the workspace pod with the verified Kata RuntimeClass, dedicated ServiceAccount, hardening settings, resource requests/limits and approved volumes.
7. Workspace connects to Coder through the approved control-plane path. The user reaches `code-server` through Coder's authenticated application proxy; do not expose the IDE pod directly to the public Internet.
8. Workspace external HTTP(S) requests go through the controlled proxy. Direct egress is blocked at the network layer even if the user removes `HTTP_PROXY` / `HTTPS_PROXY` environment variables.
9. Stop, expiry, delete and failure paths remove the pod and any per-workspace resources, revoke ephemeral credentials and record an audit event.

### 3.3 Notebook lifecycle

1. Participant requests a notebook session through the authenticated Buffr API.
2. API verifies tenant membership, sandbox entitlement, profile ID, resource ceiling and session state.
3. Generator reads the persisted `notebook_profile` and relevant `ml_feature_manifest` / `type_definition` data. It creates a typed, allow-listed profile object; it must not pass user-controlled Kubernetes YAML, Terraform, image URLs, commands, volume definitions or network rules through to KubeSpawner.
4. JupyterHub/KubeSpawner starts one notebook pod in the correct institution namespace with the same Kata, ServiceAccount, Pod Security and network invariants as the workspace tier.
5. Notebook receives data through the `ml-sandbox-service` HTTP API with `org_id` and the required ETA evidence reference. The notebook pod has no direct database connection or database secret.
6. Writable session storage is `emptyDir` only under the current target. Session termination deletes that ephemeral storage.
7. GPU is unavailable unless an approved pilot profile exists and the scheduler, driver stack, RuntimeClass, device plugin, limits and policy have all been tested.

### 3.4 Namespace boundary interpretation

Interpret “one sandbox namespace per sandbox” together with the later instruction “per-institution sandbox namespaces” as follows: the namespace represents an institution's isolated sandbox environment/replica. Participants and their workspaces are separate pods and resources inside that namespace. Do not create one namespace per participant, and do not place every institution into one shared untrusted namespace.

If the product later supports multiple independent sandboxes for the same institution that need separate security or lifecycle boundaries, introduce an explicit `sandbox_instance_id` namespace mapping. Do not improvise this mapping in a pod template.

---

## 4. Repository work and file ownership

Keep the supplied file map and make each artifact executable or verifiable. Avoid duplicate canonical documents.

| Path | Required implementation outcome |
|---|---|
| `docs/COMPUTE_PLANE_TARGET.md` | Canonical architecture decision and current as-built status. It must distinguish target, repo-only work, and live verified state. |
| `docs/IMPLEMENTATION_PLAN.md` | Ordered work packages, owners, dependencies, exact validation commands and evidence locations. |
| `docs/GAPS.md` | G-083 and related gaps have clear status, owner, dependency and closure evidence. |
| `docs/ARCHITECTURE.md` §5.5 | Institution namespace boundary and participant pod model agree with API and compute-plane docs. |
| `docs/API.md` | Map services, routes, provisioning API, pod/workload mapping, tenant identity and lifecycle. |
| `docs/DESIGN_SYSTEM.md` | Gateway/service naming only where required; no speculative naming work. |
| `k8s/runtime-class.yaml` | Either a reviewed custom RuntimeClass/alias or a documented reference to the chart-managed RuntimeClass. Never conflict with Kata Deploy ownership. |
| `k8s/workspace-untrusted-pod.yaml` | Minimal reference workspace pod satisfying every guard invariant. |
| `k8s/serviceaccount-workspace-untrusted.yaml` | Dedicated ServiceAccount with `automountServiceAccountToken: false`; no RoleBinding unless a concrete API permission is justified. |
| `k8s/networkpolicy-untrusted.yaml` | Namespace baseline default deny plus the narrowly allowed DNS, Coder and egress-proxy paths. |
| `k8s/egress-blocklist.configmap.yaml` | Explicit blocklist configuration consumed by the proxy/controller. A ConfigMap alone is not enforcement. |
| `k8s/cilium-fqdn-policy.example.yaml` | FQDN egress policy attached to the controlled egress proxy/gateway pods, not a broad Internet rule on workspace pods. |
| `k8s/coder-template-workspace.tf` | Reviewable Coder v2 Terraform template with Kata, security context, dedicated ServiceAccount, no automounted API token and owner-only IDE access. |
| `k8s/jupyterhub-values.yaml` | JupyterHub chart values with dangerous broad single-user egress defaults disabled and a narrowly specified policy. |
| `k8s/notebook-pod-untrusted.yaml` | Reference notebook pod matching workspace isolation invariants. |
| `k8s/boot-time.measure.py` | Reproducible Kata workspace start-time harness; explicit `no cluster` failure is retained. |
| `scripts/guard-k8s-isolation.mjs` | Static policy guard over every untrusted pod and related YAML/Terraform artifacts. |
| `scripts/workspace-egress-probes.mjs` | Adversarial probes; refuses live mode unless explicit opt-in and staging prerequisites are present. |
| `k8s/generated/` | Generated manifests only; gitignored and reproducible from versioned source/profile data. |
| `.github/workflows/` (or existing CI path) | Run static validation and guards for every PR touching the relevant paths. No production `apply` in CI. |
| `.githooks/pre-push` | Run the same local guard/validation path before pushes. |
| `TESTING.md` | Commands, expected results, environment prerequisites and dated evidence. |
| `SECURITY.md` | Network boundary, credential boundary, runtime isolation and known limitations. |

Do not duplicate a canonical doc. The supplied target says the consolidated compute-plane target supersedes the earlier compute-plane, notebook-tier and CNI-verification docs; retain redirects/links only if needed by existing references.

---

## 5. Gate 1 — Repository target, guard and CI wiring

**Purpose:** Complete all repo-only work while no production cluster is available. This gate can close without a live cluster only for the repo/static sub-items; it does not close Kata, network or notebook runtime gates.

### Work items

1. Inventory all `k8s/` manifests and identify which are templates, examples, generated files or intended to be applied.
2. Label each manifest as `reference`, `generated`, `staging-apply` or `production-apply`. Generated files must remain out of source control unless the repository's build policy explicitly says otherwise.
3. Implement the guard as a parser-based check, not a collection of brittle regular expressions. Parse YAML documents and Terraform source. Fail closed on malformed YAML, unknown untrusted pod types or missing required fields.
4. Make the Coder Terraform template emit the same security invariants as `workspace-untrusted-pod.yaml`.
5. Add deterministic unit fixtures: one valid workspace pod, one valid notebook pod, and negative fixtures for each forbidden configuration.
6. Add CI path filters for `k8s/**`, `scripts/**`, relevant docs and lockfiles. Ensure the workflow actually invokes the guard and fails on non-zero exit status.
7. Wire `.githooks/pre-push` to run the same guard and quick validation. Do not make CI or the hook silently skip the guard when a command is missing.
8. Add a documentation-canonicality check if one already exists; do not invent a second conflicting doc framework.

### Guard invariants (minimum)

For every untrusted workspace/notebook pod:

- `runtimeClassName` is the configured Kata RuntimeClass; reject missing or `runc`/default runtime.
- `serviceAccountName` is the dedicated untrusted ServiceAccount, never `default`.
- `automountServiceAccountToken: false` is set at pod level and on the ServiceAccount.
- `hostNetwork`, `hostPID`, `hostIPC`, privileged mode, host ports and hostPath volumes are absent/false.
- `runAsNonRoot: true`; fixed non-root UID/GID where supported by the image.
- `allowPrivilegeEscalation: false`; drop all Linux capabilities; seccomp `RuntimeDefault`.
- `readOnlyRootFilesystem: true` unless a documented technical exception exists; writable paths must be explicit `emptyDir` or separately approved storage.
- CPU, memory and ephemeral-storage requests/limits are present and within profile ceilings.
- Image references are pinned to immutable digests for production. No `:latest` tags.
- No inline secrets, provider keys, database URLs, kubeconfigs or platform-admin tokens.
- No wildcard egress (`0.0.0.0/0`, `::/0`) in untrusted namespace policies.
- Every untrusted namespace has default-deny ingress and egress plus only explicit allow rules.
- FQDN rules are attached to the egress proxy/gateway, not used as a substitute for blocking direct egress from user pods.
- The blocklist ConfigMap is actually mounted/read by the egress proxy or consumed by a policy controller. Fail if it is orphaned.
- Generated notebook profiles can only select allow-listed image digests, resource envelopes, runtime and feature sets.

### Example CI workflow skeleton

Adapt the commands and package manager to the repository's actual Node/Python/Terraform setup. Pin tool versions in the repository rather than downloading an unpinned `latest` binary during every build.

```yaml
name: sandbox-compute-guard

on:
  pull_request:
    paths:
      - "k8s/**"
      - "scripts/**"
      - "docs/COMPUTE_PLANE_TARGET.md"
      - "docs/IMPLEMENTATION_PLAN.md"
      - "docs/GAPS.md"
      - "**/*.tf"
      - "**/*.lock.hcl"
  push:
    paths:
      - "k8s/**"
      - "scripts/**"
      - "docs/COMPUTE_PLANE_TARGET.md"
      - "docs/IMPLEMENTATION_PLAN.md"
      - "docs/GAPS.md"
      - "**/*.tf"
      - "**/*.lock.hcl"

jobs:
  static-guard:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version-file: .nvmrc
          cache: npm
      - uses: actions/setup-python@v5
        with:
          python-version: "3.12"
      - run: npm ci
      - run: node --check scripts/guard-k8s-isolation.mjs
      - run: node scripts/guard-k8s-isolation.mjs
      - run: node --check scripts/workspace-egress-probes.mjs
      - run: python -m py_compile k8s/boot-time.measure.py
      - run: terraform fmt -check -recursive
```

If the repository does not use GitHub Actions, implement the equivalent in its current CI provider. The important requirement is executable enforcement, not a particular CI vendor.

### Gate 1 exit criteria

- Guard passes against all current intended manifests.
- Each negative fixture fails for the expected reason.
- Terraform formatting/validation runs using the locked provider version.
- CI and pre-push both demonstrably execute the guard.
- The Coder pod template and reference pod satisfy the same invariants.
- Docs agree on the namespace boundary and runtime split.
- No infrastructure apply, Helm install or purchase is performed as part of this gate.

---

## 6. Gate 2 — Kata runtime on workspace pods

**Purpose:** Prove only workspace pods run under Kata while the 53 platform services continue on `runc`.

### Preconditions

- G-061 approved hosting target and budget.
- CRAN hand-over is recorded for the live work that depends on it.
- Worker host supports hardware virtualization. If the Kubernetes node is itself a VM, nested virtualization must be enabled and the required KVM device must be available to the runtime.
- Kubernetes, container runtime and Kata versions are selected and pinned together. Check Kata's compatibility matrix and current install prerequisites before installation.
- Containerd CRI is enabled; `runc` remains installed for normal services.
- A test node pool is labelled for Kata and isolated from control-plane nodes.

### Installation sequence

1. Create/verify the Kubernetes cluster and the chosen policy-enforcing CNI.
2. Confirm worker-node architecture, CPU virtualization flags, kernel modules and `/dev/kvm` availability.
3. Install the pinned Kata Deploy Helm chart using the official installation procedure. Start with the general-purpose Kata runtime supported by the actual node hardware.
4. Select only the worker nodes approved for Kata using labels/taints and the Kata Deploy node selector. Do not install Kata on control-plane nodes unnecessarily.
5. Inspect the RuntimeClass resources generated by the chart. Record the exact name, handler, node selector, tolerations and overhead.
6. Configure/confirm `overhead.podFixed` using measurements from the selected runtime. Pod overhead must be included in scheduler capacity calculations.
7. Create the dedicated workspace ServiceAccount and namespace-level Pod Security Admission configuration.
8. Submit the minimal test workspace pod with the actual installed RuntimeClass.
9. Prove the runtime from inside the pod, then compare against a normal `runc` pod. Do not rely solely on the pod manifest field as proof.
10. Run the boot-time harness multiple times on an otherwise measured node and record method, sample count, median, p95, image cache state and node shape. Do not report one cold start as the baseline.
11. Run a regression check over all existing platform workloads: all 53 NestJS services remain healthy and do not acquire the Kata runtime.

### Example minimal Kata pod

This is a reference manifest. `kata-qemu-runtime-rs` is a reference name only; change it to the exact RuntimeClass returned by the pinned Kata Deploy installation.

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: workspace-kata-smoke
  namespace: workspace-demo
  labels:
    app.kubernetes.io/name: buffr-workspace
    buffr.io/workload: untrusted-workspace
spec:
  runtimeClassName: kata-qemu-runtime-rs
  serviceAccountName: workspace-untrusted
  automountServiceAccountToken: false
  restartPolicy: Never
  securityContext:
    runAsNonRoot: true
    runAsUser: 1000
    runAsGroup: 1000
    seccompProfile:
      type: RuntimeDefault
  containers:
    - name: smoke
      image: registry.example.invalid/buffr/workspace-smoke@sha256:REPLACE_WITH_REAL_DIGEST
      command: ["sh", "-lc", "uname -r; id; sleep 3600"]
      securityContext:
        allowPrivilegeEscalation: false
        privileged: false
        readOnlyRootFilesystem: true
        capabilities:
          drop: ["ALL"]
      resources:
        requests:
          cpu: "250m"
          memory: "512Mi"
          ephemeral-storage: "1Gi"
        limits:
          cpu: "1"
          memory: "1Gi"
          ephemeral-storage: "2Gi"
      volumeMounts:
        - name: tmp
          mountPath: /tmp
  volumes:
    - name: tmp
      emptyDir:
        sizeLimit: 512Mi
```

The test image must be built and pinned by Buffr. Do not deploy the placeholder registry or digest above.

### Runtime proof

- `kubectl get runtimeclass` shows the expected Kata RuntimeClass.
- `kubectl get pod -n workspace-demo workspace-kata-smoke -o yaml` shows the selected runtime class.
- Pod starts successfully on a Kata-labelled worker.
- Inside the workload, the guest kernel/runtime evidence differs from a normal host `runc` container as expected for the installed Kata configuration.
- Node events and container runtime logs show no silent fallback.
- `kubectl describe pod` has no scheduling, runtime handler or KVM errors.
- Boot-time result is recorded with environment and sample metadata.
- A platform NestJS pod remains on the default runtime and remains healthy.

### Fail-closed behaviour

If the Kata RuntimeClass is missing, the Kata node is unavailable, or the runtime handler cannot start, the provisioning request must enter `FAILED` (with a safe user-facing reason and internal diagnostic). It must not retry by removing `runtimeClassName` or by switching to the Docker/`runc` path in production.

---

## 7. Gate 3 — Enforced default-deny networking and controlled HTTP egress

**Purpose:** Prove that a compromised workspace or notebook cannot use arbitrary network access to reach the Internet, another tenant, internal services, node services, cloud metadata or the Kubernetes control plane.

### 7.1 Do not confuse the network controls

- Kubernetes `NetworkPolicy` supplies namespace/pod-scoped allow rules and default isolation. It is enforced only when the installed CNI implements NetworkPolicy.
- Standard Kubernetes `NetworkPolicy` does not natively express FQDN allow-lists.
- Cilium `toFQDNs` is a Cilium-specific policy feature that learns DNS results and permits the corresponding addresses. It requires the DNS path/policy to be configured as documented.
- Cilium Egress Gateway routes/SNATs matching traffic through selected nodes to provide predictable source IPs. It is not an HTTP proxy and does not itself validate HTTP methods, host headers, CONNECT targets or URL paths.
- An application-layer HTTP(S) proxy is the control that validates the requested host, scheme, port, identity, reason and review date. Cilium policy/firewall then restricts what that proxy can reach.

Therefore Buffr needs both: **workload-to-proxy network isolation** and **proxy-to-destination FQDN policy**. Egress Gateway is optional for fixed source-IP routing, not a substitute for either control.

### 7.2 Workspace namespace network policy

The following is a baseline illustration. Replace namespace labels and service labels with the labels actually deployed by Buffr. The DNS target must be the real CoreDNS/kube-dns service endpoints for the chosen cluster. Add only the Coder service connection actually required by the chosen Coder topology.

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: untrusted-default-deny
  namespace: workspace-demo
spec:
  podSelector: {}
  policyTypes:
    - Ingress
    - Egress
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: untrusted-allow-required-egress
  namespace: workspace-demo
spec:
  podSelector:
    matchLabels:
      buffr.io/workload: untrusted-workspace
  policyTypes:
    - Egress
  egress:
    # Cluster DNS only. Resolve the actual DNS pod labels/namespace for this cluster.
    - to:
        - namespaceSelector:
            matchLabels:
              kubernetes.io/metadata.name: kube-system
          podSelector:
            matchLabels:
              k8s-app: kube-dns
      ports:
        - protocol: UDP
          port: 53
        - protocol: TCP
          port: 53
    # The controlled application-layer HTTP(S) proxy only.
    - to:
        - namespaceSelector:
            matchLabels:
              kubernetes.io/metadata.name: buffr-egress
          podSelector:
            matchLabels:
              app.kubernetes.io/name: buffr-http-egress-proxy
      ports:
        - protocol: TCP
          port: 3128
    # Add a separate explicit rule for the Coder server if it is in-cluster.
    # Do not use a namespace-wide or cluster-wide allow rule.
```

The default-deny policy above must exist before the first untrusted pod is created. Pre-provision institution namespaces and validate their network-policy state before allowing scheduling. Do not create a pod and assume the policy controller will be ready in time.

For notebook pods, add only the necessary ingress from the JupyterHub proxy/controller and required egress to the Hub/API, DNS and HTTP proxy. Do not copy a broad JupyterHub chart-generated egress allow rule into the tenant namespace.

### 7.3 Cilium FQDN egress policy — apply to the proxy, not participant pods

This example shows the pattern. It is not a production allow-list until each domain is confirmed with a service owner, use case, reason and review date. The egress proxy's DNS requests must use trusted cluster DNS so Cilium can observe the relevant DNS responses.

```yaml
apiVersion: cilium.io/v2
kind: CiliumNetworkPolicy
metadata:
  name: buffr-egress-proxy-partner-hosts
  namespace: buffr-egress
spec:
  endpointSelector:
    matchLabels:
      app.kubernetes.io/name: buffr-http-egress-proxy
  egress:
    # DNS: explicitly allow the resolver and only the names approved for this proxy.
    - toEndpoints:
        - matchLabels:
            k8s:io.kubernetes.pod.namespace: kube-system
            k8s:k8s-app: kube-dns
      toPorts:
        - ports:
            - port: "53"
              protocol: ANY
          rules:
            dns:
              - matchName: "partner-test.example.org"
              - matchName: "packages.example.org"
    # Network access to the resulting FQDN addresses, restricted to TLS.
    - toFQDNs:
        - matchName: "partner-test.example.org"
        - matchName: "packages.example.org"
      toPorts:
        - ports:
            - port: "443"
              protocol: TCP
```

The example names are placeholders. Do not copy them into production. For an allowed plain HTTP service, add port 80 only with an explicit business reason and expiry/review date. Do not enable UDP/443 (HTTP/3/QUIC) unless it is separately reviewed and supported by the design.

### 7.4 HTTP proxy requirements

Implement the controlled proxy as a separately deployed, monitored service in a trusted namespace. Its policy/config source must be versioned and auditable.

It must:

- Accept only HTTP requests and HTTPS `CONNECT` to approved hostnames and ports.
- Reject raw TCP tunnels, arbitrary SOCKS, arbitrary UDP, SMTP, FTP, SSH and all unapproved protocols.
- Validate the requested hostname against the allow-list before resolving it.
- Reject IP-literal destinations unless an explicitly approved exception exists.
- Resolve names using the trusted resolver; validate every A and AAAA result before connecting.
- Reject loopback, unspecified, link-local, private, multicast, reserved, node, pod, service and cloud-metadata destinations. Build the blocked ranges from the actual cluster and hosting network configuration; do not hardcode an incomplete list.
- Re-check destination addresses after redirects and on every new connection; defend against DNS rebinding and time-of-check/time-of-use changes.
- Reject access to Kubernetes API endpoints, node management ports, cloud metadata endpoints and Buffr control-plane/private services.
- Enforce per-workspace or per-tenant quotas, connection/time limits and request-size limits.
- Log tenant/sandbox/workspace identity, destination FQDN, port, allow/deny decision, policy version, request time, byte counts and reason without logging secrets or sensitive payloads by default.
- Require every new FQDN entry to have a named owner, purpose, approval, ticket/change reference and `review_by` date. Expired entries are denied until reviewed.
- Be highly available enough that failure results in blocked egress, not direct Internet fallback.

`HTTP_PROXY` and `HTTPS_PROXY` variables are convenience settings, not security boundaries. Network policy must make direct egress fail even if the user unsets them.

**TLS limitation:** HTTPS `CONNECT` normally lets the proxy authorize the target hostname and port but does not expose encrypted URL paths or request bodies. Do not claim URL-path inspection unless Buffr deliberately deploys TLS interception/termination with the associated certificate, privacy, legal and operational controls. Host-level allow-listing is the baseline.

### 7.5 Make the blocklist ConfigMap live

`k8s/egress-blocklist.configmap.yaml` is configuration only. It has zero security effect unless the proxy or a controller reads and enforces it. Implementation must:

1. Define the configuration schema and version.
2. Mount or load the ConfigMap in the proxy/controller.
3. Validate it at startup; refuse readiness if invalid or missing.
4. Reload safely on policy change, with last-known-good behaviour defined.
5. Test every blocked range and record the proxy/policy version.
6. Ensure the proxy egress policy itself prevents reaching blocked ranges at the CNI/firewall layer as defence in depth.

Include at least the actual cluster Pod CIDR, Service CIDR, node/management CIDRs, loopback, link-local, RFC1918 ranges, IPv6 local/private/link-local ranges where IPv6 is enabled, and the relevant cloud metadata endpoints. This must be generated from the actual infrastructure inventory, not copied as a static incomplete list.

### 7.6 JupyterHub chart networking — disable permissive defaults

Zero to JupyterHub exposes `singleuser.networkPolicy.egressAllowRules`. Some flags can allow non-private Internet egress or private network access. The sandbox must explicitly turn off the broad allowances and then add only the required paths.

Example starting point (adjust internal destinations to the deployed Hub/proxy layout):

```yaml
singleuser:
  networkPolicy:
    enabled: true
    egressAllowRules:
      cloudMetadataServer: false
      dnsPortsCloudMetadataServer: false
      dnsPortsKubeSystemNamespace: false
      dnsPortsPrivateIPs: false
      nonPrivateIPs: false
      privateIPs: false
    egress: []
```

Then render the chart and inspect the actual generated `NetworkPolicy` resources. Add explicit DNS, Hub/proxy and egress-proxy rules through the chart configuration or Buffr-owned policies. Do not assume `egress: []` means zero network connectivity: the chart composes core rules and enabled `egressAllowRules`. The final rendered policies are the artifact to inspect and test.

### 7.7 Gate 3 tests

Run these only in a dedicated staging cluster after CRAN hand-over and the approved test window. Use an isolated test account and non-sensitive data.

**Must succeed:**

- DNS to the approved cluster resolver.
- Workspace-to-Coder control-plane path required for the workspace to register.
- Workspace-to-Buffr HTTP proxy on the approved port.
- Proxy-to-each-currently-allowed FQDN on the approved port.
- Notebook-to-`ml-sandbox-service` through the defined internal API path only.

**Must fail:**

- Workspace directly to an unlisted public IP.
- Workspace directly to an unlisted public FQDN, even with proxy variables removed.
- Workspace directly to an allowed partner IP, bypassing the proxy.
- Workspace to another tenant namespace/pod/service.
- Workspace to NodePort, node management address, kubelet, Kubernetes API, control-plane/private services not expressly allow-listed.
- Workspace and proxy to cloud metadata IPs/endpoints.
- Proxy to IP-literal, private, loopback, link-local, multicast, service/pod CIDR or unapproved redirect target.
- Proxy to an unlisted FQDN, unapproved port, raw tunnel or UDP destination.
- DNS rebinding attempt resolving from an allowed FQDN to a blocked address.

Capture CNI identity, policy verdict, proxy decision log and command output for each test. A timeout alone is not sufficient evidence; distinguish policy denial from DNS failure, route failure and application failure.

---

## 8. Coder v2 workspace implementation

### 8.1 Control-plane permissions

Coder's provisioner needs enough Kubernetes permission to create, read, update and delete the workspace resources in the intended namespace. The workspace pod itself must not inherit those provisioner credentials.

- Keep provisioner Kubernetes credentials in the trusted control plane.
- Use namespace-scoped RBAC where possible.
- Never mount the provisioner's kubeconfig or service-account token into a workspace pod.
- Do not use cluster-admin for routine workspace provisioning.
- Provisioner permissions must be tested with `kubectl auth can-i` and captured in the deployment evidence.
- If one provisioner services multiple institution namespaces, document the tenant-to-namespace authorization mapping and protect it with tests. Do not trust a caller-supplied namespace string.

### 8.2 Terraform template requirements

Use Coder v2's Terraform template model and the Kubernetes provider version locked by the repository. The example below uses `kubernetes_pod_v1`; if the repository already uses `kubernetes_pod`, retain the resource family compatible with its locked provider, but preserve the same PodSpec fields.

```hcl
resource "coder_agent" "main" {
  os            = "linux"
  arch          = "amd64"
  api_key_scope = "no_user_data"

  startup_script = <<-EOT
    set -euo pipefail
    # Install/use the pinned code-server build supplied by the Buffr image.
    # Do not curl an unpinned installer during every workspace start.
    /opt/buffr/bin/start-code-server
  EOT
}

resource "kubernetes_pod_v1" "workspace" {
  count = data.coder_workspace.me.start_count

  metadata {
    name      = "buffr-${data.coder_workspace.me.id}"
    namespace = var.namespace
    labels = {
      "app.kubernetes.io/name" = "buffr-workspace"
      "buffr.io/workload"      = "untrusted-workspace"
      "buffr.io/tenant-id"      = var.tenant_label
      "buffr.io/workspace-id"  = data.coder_workspace.me.id
    }
  }

  spec {
    runtime_class_name              = var.kata_runtime_class
    service_account_name            = "workspace-untrusted"
    automount_service_account_token = false
    restart_policy                  = "Never"

    security_context {
      run_as_non_root = true
      run_as_user     = 1000
      run_as_group    = 1000
      fs_group        = 1000

      seccomp_profile {
        type = "RuntimeDefault"
      }
    }

    container {
      name              = "workspace"
      image             = var.workspace_image_digest
      image_pull_policy = "IfNotPresent"
      command           = ["/bin/sh", "-lc", coder_agent.main.init_script]

      env {
        name  = "CODER_AGENT_TOKEN"
        value = coder_agent.main.token
      }
      env {
        name  = "HTTP_PROXY"
        value = "http://buffr-http-egress-proxy.buffr-egress.svc:3128"
      }
      env {
        name  = "HTTPS_PROXY"
        value = "http://buffr-http-egress-proxy.buffr-egress.svc:3128"
      }
      env {
        name  = "NO_PROXY"
        value = "localhost,127.0.0.1,.svc,.cluster.local"
      }

      security_context {
        run_as_non_root             = true
        run_as_user                 = 1000
        allow_privilege_escalation  = false
        privileged                  = false
        read_only_root_filesystem   = true

        capabilities {
          drop = ["ALL"]
        }
      }

      resources {
        requests = {
          cpu                 = var.cpu_request
          memory              = var.memory_request
          "ephemeral-storage" = var.ephemeral_storage_request
        }
        limits = {
          cpu                 = var.cpu_limit
          memory              = var.memory_limit
          "ephemeral-storage" = var.ephemeral_storage_limit
        }
      }

      volume_mount {
        name       = "workspace-tmp"
        mount_path = "/tmp"
      }
      volume_mount {
        name       = "workspace-home"
        mount_path = "/home/coder"
      }
    }

    volume {
      name = "workspace-tmp"
      empty_dir {
        size_limit = "512Mi"
      }
    }
    volume {
      name = "workspace-home"
      empty_dir {
        size_limit = var.workspace_disk_limit
      }
    }
  }
}

resource "coder_app" "code_server" {
  agent_id     = coder_agent.main.id
  slug         = "code-server"
  display_name = "Code Server"
  url          = "http://localhost:13337"
  share        = "owner"
}
```

**Template adaptation requirements:**

- `var.namespace`, `var.tenant_label`, `var.kata_runtime_class`, resource ceilings and image digest must come from trusted, validated template inputs or a server-side tenant mapping. Do not expose namespace or runtime class as an unrestricted participant parameter.
- `var.workspace_image_digest` must be immutable and allow-listed. Do not accept arbitrary registry/image strings from the browser.
- Confirm the Coder agent needs only `CODER_AGENT_TOKEN`; the `no_user_data` scope is a deliberately restricted scope. If a workspace requires Git credentials, provide a separate narrowly scoped/dynamic credential rather than widening the agent token.
- The token above is the short-lived workspace agent credential required by Coder. It is not a kubeconfig or cloud/platform-admin credential. Do not claim the workspace is literally credential-free.
- `code-server` must not be exposed through a public Service/Ingress. The `coder_app` path is the authenticated entry point; confirm the template's app sharing settings and Coder organization policy.
- The example uses ephemeral storage. If persistence is required, approve it separately and use a per-workspace PVC with encryption, access mode, retention, backup and deletion rules. Never share a writable home volume across tenants.
- Add explicit probes, termination grace period, autostop/expiry policy, idle shutdown and cleanup. The snippet is an implementation skeleton, not a complete production template.
- Review the exact Kubernetes provider schema before merge and run `terraform fmt`, `terraform validate`, Coder template validation and a staging workspace provision/stop/delete cycle.

### 8.3 Docker fallback

Retain the existing Docker provisioner for local/dev only. Add an explicit provider-selection setting in the trusted deployment configuration:

- `development`: Docker provisioner allowed.
- `staging` / `production`: Kubernetes + Kata required for every untrusted workload.
- If production Kata readiness fails, provisioning fails closed with a visible operational error. No transparent Docker or `runc` fallback.

---

## 9. Gate 4 — JupyterHub, KubeSpawner and notebook tier

**Prerequisite:** Gate 3 must have a dated passing network enforcement result. Gate 4 is not allowed to bypass Gate 3 because notebook code is untrusted code too.

### 9.1 Helm values and KubeSpawner security

Use a pinned Zero to JupyterHub chart and a pinned JupyterHub/KubeSpawner compatibility set. The actual generated single-user pod and NetworkPolicy must be inspected after Helm rendering.

Example configuration fragment:

```yaml
singleuser:
  networkPolicy:
    enabled: true
    egressAllowRules:
      cloudMetadataServer: false
      dnsPortsCloudMetadataServer: false
      dnsPortsKubeSystemNamespace: false
      dnsPortsPrivateIPs: false
      nonPrivateIPs: false
      privateIPs: false
    egress: []

  extraPodConfig:
    runtimeClassName: kata-qemu-runtime-rs
    serviceAccountName: notebook-untrusted
    automountServiceAccountToken: false

  podSecurityContext:
    runAsNonRoot: true
    runAsUser: 1000
    runAsGroup: 1000
    fsGroup: 1000
    seccompProfile:
      type: RuntimeDefault

  containerSecurityContext:
    allowPrivilegeEscalation: false
    readOnlyRootFilesystem: true
    capabilities:
      drop:
        - ALL

  storage:
    type: none
```

Check the chart schema for the pinned release. If `storage.type: none` is not supported by the selected chart version, configure KubeSpawner to use only the approved ephemeral `emptyDir` path and verify the rendered pod. Do not substitute a default PVC without an explicit storage decision.

The chart may create network policies for Hub/proxy/single-user communications. Set broad egress flags to false, render the chart, inspect every generated policy and add Buffr's explicit allow rules. The platform must prove that the rendered chart does not restore general Internet access.

### 9.2 KubeSpawner config fragment

KubeSpawner exposes `extra_pod_config` for PodSpec fields such as `runtimeClassName`; it also exposes `service_account`, `automount_service_account_token`, `pod_security_context` and `container_security_context`. Use the configuration API that matches the installed KubeSpawner release.

```python
from kubespawner import KubeSpawner

KATA_RUNTIME_CLASS = "kata-qemu-runtime-rs"  # must match the installed RuntimeClass

c.JupyterHub.spawner_class = KubeSpawner

c.KubeSpawner.service_account = "notebook-untrusted"
c.KubeSpawner.automount_service_account_token = False
c.KubeSpawner.extra_pod_config = {
    "runtimeClassName": KATA_RUNTIME_CLASS,
    "automountServiceAccountToken": False,
    "enableServiceLinks": False,
}
c.KubeSpawner.pod_security_context = {
    "runAsNonRoot": True,
    "runAsUser": 1000,
    "runAsGroup": 1000,
    "fsGroup": 1000,
    "seccompProfile": {"type": "RuntimeDefault"},
}
c.KubeSpawner.container_security_context = {
    "allowPrivilegeEscalation": False,
    "readOnlyRootFilesystem": True,
    "capabilities": {"drop": ["ALL"]},
}
```

This is the core hardening fragment. Add profile selection and service/proxy permissions through the pinned chart and KubeSpawner API. Do not rely on a user-supplied `user_options` dictionary without validating every field; KubeSpawner explicitly warns that user options may be supplied through the REST API.

### 9.3 Profile generator contract

The generator reads the database; it does not accept arbitrary pod specs from the participant.

**Inputs:**

- `ml_sandbox_sessions.notebook_profile`.
- `ml_feature_manifest` entries in the supported `type_definition` domain.
- `org_id` derived from the authenticated tenant/session.
- ETA evidence row identifier required by the data API contract.
- Versioned server-side profile catalog.

**Outputs:**

- One validated JupyterHub `profileList` entry per permitted profile.
- CPU/memory/ephemeral-storage requests and limits within approved ceilings.
- Approved image digest from the server-side image catalogue.
- Fixed Kata RuntimeClass and `notebook-untrusted` ServiceAccount.
- Fixed security context and approved `emptyDir` storage.
- Feature manifest passed to the notebook through a constrained configuration or API response, not as a privileged volume or DB connection.

**Reject:**

- Unknown profile IDs or unknown `type_definition` values.
- Image names, tags or digests not in the approved catalogue.
- Any user-controlled `runtimeClassName`, `serviceAccountName`, `nodeSelector`, toleration, volume, hostPath, init container, command, capability, privileged setting, network rule or resource request above the ceiling.
- GPU requests unless `GPU_PILOT_ENABLED` is explicitly approved and all GPU prerequisites are present.
- Cross-tenant `org_id` / ETA evidence references.

Example profile-list shape (the generator should construct this from validated records, not hardcode a participant form):

```python
profile_list = [
    {
        "display_name": "CPU — Basic Analytics",
        "slug": "credit-risk-basic",
        "default": True,
        "kubespawner_override": {
            "image": "registry.example.invalid/buffr/notebook@sha256:REPLACE_WITH_APPROVED_DIGEST",
            "cpu_guarantee": 1,
            "cpu_limit": 2,
            "mem_guarantee": "2G",
            "mem_limit": "4G",
            "extra_pod_config": {
                "runtimeClassName": KATA_RUNTIME_CLASS,
                "serviceAccountName": "notebook-untrusted",
                "automountServiceAccountToken": False,
            },
        },
    }
]
```

Keep `credit-risk-basic` explicitly labelled as a stand-in until the product owner confirms its final purpose and data permissions (G-062). The profile name is not permission to access a particular dataset.

### 9.4 Notebook data contract

- Notebook pod calls `ml-sandbox-service` over the allowed internal HTTP API path.
- Service validates the notebook session, `org_id`, user/session permissions and ETA evidence reference on every request.
- Service returns only the fields/features required for the current notebook task.
- No notebook connection string, database password, ORM credential or broad internal service token is mounted into the pod.
- All notebook API reads/writes produce audit records with participant, tenant, session, profile, dataset/evidence scope and request timestamp.
- `ModelClient` remains an interface/adapter boundary. Model provider secrets belong in a trusted service or approved secret broker, never in the notebook image or general profile manifest.

### 9.5 Gate 4 exit criteria

- Pinned JupyterHub chart and KubeSpawner versions are recorded.
- Values render successfully and the generated user pod has the exact Kata RuntimeClass and security settings.
- User pod ServiceAccount token is not mounted.
- Rendered `NetworkPolicy` does not permit broad Internet egress.
- Notebook profile generator reads the intended DB fields and produces reproducible output.
- Invalid and cross-tenant profile requests fail.
- CPU notebook starts, serves JupyterLab and accesses only the intended data API.
- Notebook pod has no direct database access and no unexpected writable volume.
- GPU remains disabled unless a separately approved pilot is evidenced.
- Notebook termination removes pod and ephemeral data; audit record is retained under Buffr's retention policy.

---

## 10. API and lifecycle wiring

This section defines the interface the NestJS API/controller must implement. Adapt names to the existing modules; do not create duplicate endpoints if equivalent routes already exist.

### 10.1 Public request shape

Accept a small business-level request, not Kubernetes configuration:

```json
{
  "sandboxId": "sandbox_123",
  "workloadType": "workspace",
  "profileId": "nodejs-standard",
  "idempotencyKey": "client-generated-unique-value"
}
```

For notebook sessions, `workloadType` is `notebook` and `profileId` identifies an approved notebook profile. Do not accept `namespace`, `org_id`, image, command, YAML, Terraform, RuntimeClass, ServiceAccount, volume or arbitrary network-policy fields from the client.

The backend derives the authenticated participant, tenant and `org_id` from the identity/session. If the API already has a tenant context guard, reuse it.

### 10.2 Internal provisioning contract

Create a typed internal object only after authorization and profile validation:

```ts
export type SandboxWorkloadType = "workspace" | "notebook";

export interface ProvisionSandboxWorkloadCommand {
  requestId: string;
  idempotencyKey: string;
  tenantId: string;
  orgId: string;
  sandboxId: string;
  participantId: string;
  workloadType: SandboxWorkloadType;
  profileId: string;
  namespace: string;       // resolved server-side, never trusted from client
  runtimeClassName: string; // fixed to approved Kata class for production
  policyVersion: string;
}
```

The internal command is not a DTO exposed to public clients. It must only be constructed by the authorized service after resolving the tenant-to-namespace mapping.

### 10.3 State machine

Use a persisted lifecycle state machine with idempotent transitions:

`REQUESTED → VALIDATING → QUEUED → PROVISIONING → STARTING → RUNNING → STOPPING → TERMINATED`

Failure/expiry paths:

`VALIDATING|QUEUED|PROVISIONING|STARTING → FAILED`

`RUNNING → EXPIRED → STOPPING → TERMINATED`

Rules:

- Repeated requests with the same idempotency key return the same operation/workload record.
- A workload enters `RUNNING` only after the pod is ready, the correct Kata runtime has been verified by the trusted controller, and the IDE/notebook health check succeeds.
- RuntimeClass missing, policy missing, namespace not ready, image not approved or quota exceeded causes fail-closed rejection.
- Deletion is idempotent. Retries cannot create duplicate PVCs, services, pods or credentials.
- A failed/expired workload revokes ephemeral secrets/tokens and removes resources according to retention rules.
- Record the reason code and correlation/request ID; do not leak node topology or security internals to participants.

### 10.4 Internal controller responsibilities

The controller is trusted and owns:

1. Tenant/sandbox-to-namespace resolution.
2. Namespace pre-provisioning and readiness checks.
3. NetworkPolicy/Cilium policy and quota existence checks.
4. Profile catalogue and image digest validation.
5. Coder/JupyterHub provisioning API calls.
6. Workload health, Kata runtime verification and lifecycle reconciliation.
7. Timeouts, idle expiry, cleanup and resource accounting.
8. Security/audit event publication.

The controller must never render an arbitrary manifest received from a browser or notebook. It renders only typed, validated, versioned profiles.

---

## 11. Security, operations and observability requirements

### Identity and credentials

- Workspace and notebook ServiceAccounts have `automountServiceAccountToken: false`.
- No RoleBinding is created for untrusted ServiceAccounts unless there is a reviewed, narrowly scoped requirement.
- Coder provisioner credentials remain in the trusted provisioner process.
- Coder workspace agent token is short-lived/scoped and is the only expected Coder runtime credential in a workspace. Use `api_key_scope = "no_user_data"` where compatible; test the actual token scope.
- Notebook JupyterHub server token is scoped to the notebook's required Hub actions. It is not a Kubernetes or database credential.
- Production secrets are retrieved by trusted services through the approved secrets manager. Do not bake them into container images, generated manifests or Terraform state.

### Admission and resource controls

- Apply Pod Security Admission `restricted` to tenant namespaces, with a reviewed exception process only where Kata/CNI components need privileges in their own trusted namespaces.
- Enforce `ResourceQuota` and `LimitRange` per institution namespace.
- Set CPU, memory and ephemeral-storage requests/limits for every untrusted container.
- Apply per-tenant and per-participant concurrent workload caps, session TTL and idle autostop.
- Pin all production images to digests and scan/sign images according to Buffr's supply-chain policy.
- Avoid privileged init containers, host mounts, host namespaces and device access.

### Audit and monitoring

Capture at minimum:

- Provision request, participant, institution, sandbox, profile and idempotency key.
- Resolved namespace and policy version.
- Image digest, Kata RuntimeClass, node class (not unnecessarily exposed to participant), CPU/memory/storage allocation.
- Provisioning state changes and failure code.
- Coder/JupyterHub session ID and access events.
- Network policy decisions and proxy allow/deny events.
- Start/stop/expiry/delete events and cleanup result.
- API data access scope (`org_id`, ETA evidence reference and notebook session).

Do not log secret values, auth tokens, notebook contents, source code, raw medical/financial data or private dataset rows by default. Define retention and access restrictions for audit data separately.

### Availability and failure behaviour

- Egress proxy failure must block external egress; no direct fallback.
- CNI/policy engine not ready means no untrusted pod admission/provisioning.
- Kata worker capacity exhausted means queue or fail with a clear status; never downgrade runtime.
- Provisioner unavailable means no new workspace; existing sessions follow documented outage handling.
- Controller must reconcile resources after restart and handle orphan pods/resources.

---

## 12. Validation commands and evidence checklist

Use the repository's exact pinned command variants. The following are the minimum validation sequence inherited from the supplied target, with live-only commands separated.

### Repo-only checks (can run without a cluster)

```bash
node --check scripts/guard-k8s-isolation.mjs
node scripts/guard-k8s-isolation.mjs
node --check scripts/workspace-egress-probes.mjs
python -m py_compile k8s/boot-time.measure.py
terraform fmt -check -recursive
# Run the existing documentation-canonicality check, if configured.
# Run the notebook generator unit tests with fixtures/mocks.
```

Expected environment-dependent outcomes from the supplied target:

- `k8s/boot-time.measure.py` exits 1 with `reason: no cluster` when no cluster is available. That is an honest environment blocker, not a passing runtime measurement.
- The notebook generator exits 2 without `DATABASE_URL`. Do not treat that as a successful database-backed generation test; run mocked/unit tests repo-only, then a real integration test when a test database is available.
- The adversarial harness prepare-only mode may pass statically, but `--run` must refuse/fail until explicit opt-in and the required staging cluster/CRAN hand-over exist.

### Live preflight

```bash
kubectl config current-context
kubectl cluster-info
kubectl get nodes -o wide
kubectl get runtimeclass -o yaml
kubectl get pods -A
kubectl get networkpolicy -A
cilium status --wait
```

Use the commands applicable to the selected CNI. Do not run `cilium` commands on a Calico cluster.

### Kata smoke checks

```bash
kubectl get nodes -L kata-containers=enabled
kubectl apply -f k8s/serviceaccount-workspace-untrusted.yaml
kubectl apply -f k8s/workspace-untrusted-pod.yaml
kubectl -n workspace-demo describe pod workspace-kata-smoke
kubectl -n workspace-demo logs workspace-kata-smoke
kubectl -n workspace-demo exec workspace-kata-smoke -- uname -r
```

Also inspect node runtime logs and confirm the pod is executing under the actual Kata handler. Capture a `runc` comparison and boot-time samples.

### Network policy checks

```bash
kubectl -n workspace-demo get networkpolicy -o yaml
kubectl -n buffr-egress get ciliumnetworkpolicy -o yaml
kubectl -n workspace-demo get pods -o wide
```

Run the adversarial harness from inside an untrusted pod with the documented explicit opt-in only in staging. Capture Hubble/Cilium policy verdicts (or the equivalent Calico policy telemetry), proxy logs and expected failure outputs. Verify the CNI is enforcing the policy; manifest existence alone is not proof.

### Coder and notebook checks

- Validate Coder template using the installed Coder version and locked Terraform provider.
- Create, connect to, stop, restart, expire and delete a Coder workspace.
- Confirm browser access goes through Coder; direct public pod access is absent.
- Confirm the workspace receives no Kubernetes service-account token or provisioner credential.
- Render JupyterHub chart values and inspect every resulting single-user NetworkPolicy.
- Spawn a CPU notebook; confirm Kata runtime, non-root security, no service-account token, no DB connection and only approved HTTP API access.
- Test profile validation, cross-tenant rejection, idempotency, timeout, cleanup and expired-session paths.

### Evidence record template

For every gate, add one dated evidence row to the canonical tracking document:

| Field | Required value |
|---|---|
| Gate / work item | Exact gate and ticket/gap ID |
| Environment | Cluster/context, namespace, node class; no secrets |
| Version set | Kubernetes, CNI, Kata, containerd, Coder, JupyterHub, KubeSpawner, Terraform provider |
| Commit | Git SHA containing the tested code/manifests |
| Test | Exact command or test case |
| Expected | Expected allowed/denied behaviour |
| Actual | Captured result and log/verdict reference |
| Date/time | Timestamp with timezone |
| Operator/reviewer | Named responsible engineer and reviewer |
| Status | PASS / FAIL / BLOCKED; never infer PASS from a written target |

---

## 13. Rollout sequence and release gates

| Order | Work package | Can proceed now? | Closure condition |
|---|---|---:|---|
| 0 | Owner pre-flight: hosting/budget, secrets manager, CRAN hand-over, CNI, Coder endpoint, Hub tenancy, GPU disabled | No, owner decisions | Decisions recorded; G-061/G-059 satisfied where applicable |
| 1 | Gate 1 repository guard, docs, template draft, CI and pre-push | Yes | Static guard and CI pass; dated commit/evidence |
| 2 | Gate 2 Kata workspace runtime | No live work until cluster/hosting approved | Kata pod starts on verified Kata worker; boot-time and NestJS regression evidence |
| 3 | Gate 3 default-deny and controlled egress | No live adversarial run until CRAN hand-over and cluster | Allowed/blocked matrix passes; CNI enforcement and proxy policy evidence |
| 4 | Gate 4 JupyterHub/KubeSpawner notebooks | No, until Gate 3 passes and DB test path exists | Generated profile and live notebook satisfy all runtime, API, storage and network invariants |
| 5 | End-to-end product wiring and controlled pilot | Only after Gates 1–4 | User journey, audit, quota, expiry, cleanup and support operations validated |

### Rollback / containment

- Disable new workspace/notebook provisioning at the API/controller feature flag.
- Keep existing sessions isolated; do not remove network default-deny to restore availability.
- Revoke affected workspace credentials and terminate suspicious sessions.
- Preserve audit/security evidence and isolate affected tenant namespace if compromise is suspected.
- Revert to Docker only for local development. Production untrusted workloads remain unavailable until Kata/network controls recover.
- Re-validate policies and runtime before reopening provisioning.

---

## 14. Upstream code examples and authoritative references

Use these as implementation references, pin compatible release versions, and adapt the examples to Buffr's own labels, identities, namespaces and security decisions. Do not blindly copy sample images, wildcard destinations or demonstration credentials.

### Kubernetes and Kata

- [Kubernetes RuntimeClass](https://kubernetes.io/docs/concepts/containers/runtime-class/) — node selectors, tolerations and Pod overhead.
- [Kubernetes Pod Overhead](https://kubernetes.io/docs/concepts/scheduling-eviction/pod-overhead/) — how `podFixed` is added to scheduling/resource accounting.
- [Kubernetes NetworkPolicy](https://kubernetes.io/docs/concepts/services-networking/network-policies/) — default deny, DNS allowance and CNI enforcement expectations.
- [Kubernetes application security checklist](https://kubernetes.io/docs/concepts/security/application-security-checklist/) — ServiceAccount token, non-root, privilege escalation, capabilities and read-only filesystem guidance.
- [Kata Containers installation](https://github.com/kata-containers/kata-containers/blob/main/docs/installation.md) — current prerequisites and recommended Kata Deploy Helm installation.
- [Kata Containers + containerd](https://github.com/kata-containers/kata-containers/blob/main/docs/how-to/containerd-kata.md) — runtime handler integration.
- [Kata Deploy RuntimeClass selection](https://github.com/kata-containers/kata-containers/blob/main/docs/kata-deploy-runtimeclasses.md) — runtime class names and shim selection.
- [Kata Deploy Helm configuration](https://github.com/kata-containers/kata-containers/blob/main/docs/helm-configuration.md) — node selectors and chart configuration.

### Cilium and egress

- [Cilium DNS-based policies](https://docs.cilium.io/en/stable/security/dns/) — FQDN policy pattern and DNS proxy requirements.
- [Cilium Layer 7 policy](https://docs.cilium.io/en/stable/security/policy/layer7/) — DNS/HTTP policy behaviour and limitations.
- [Cilium Egress Gateway](https://docs.cilium.io/en/stable/network/egress-gateway/egress-gateway/) — source-IP routing/SNAT; not an HTTP proxy.
- [Cilium policy creation from verdicts](https://docs.cilium.io/en/stable/security/policy-creation/) — inspect observed traffic and build policies.

### Coder / Terraform

- [Coder Kubernetes Terraform template example](https://github.com/coder/coder/blob/main/examples/templates/kubernetes/main.tf) — upstream Kubernetes template and agent/app patterns.
- [Coder template examples](https://github.com/coder/coder/tree/main/examples/templates) — additional Terraform templates.
- [Coder sandbox agents](https://coder.com/docs/templates/extending-templates/sandbox-agents) — kernel/network/secret isolation and scoped agent tokens.
- [Coder workspace network isolation](https://coder.com/docs/coder-agents/platform-controls/agent-isolation) — separate pod network boundary and known limitations.
- [Terraform Kubernetes `kubernetes_pod_v1`](https://registry.terraform.io/providers/hashicorp/kubernetes/latest/docs/resources/pod_v1) — PodSpec fields including `runtime_class_name`, ServiceAccount and security context.

### JupyterHub / KubeSpawner

- [KubeSpawner configuration reference](https://jupyterhub-kubespawner.readthedocs.io/en/stable/spawner.html) — `extra_pod_config`, profile list, ServiceAccount, token mounting and security context fields.
- [Zero to JupyterHub user environment profiles](https://z2jh.jupyter.org/en/latest/jupyterhub/customizing/user-environment.html) — `profileList` and `kubespawner_override` patterns.
- [Zero to JupyterHub configuration reference](https://z2jh.jupyter.org/en/latest/resources/reference.html) — single-user network policy and egress allow-rule defaults.
- [Zero to JupyterHub chart values](https://github.com/jupyterhub/zero-to-jupyterhub-k8s/blob/main/jupyterhub/values.yaml) — upstream defaults; review before overriding.

---

## 15. Current state — do not misreport

The supplied source records the following as the current state at its review/update date:

- The compute-plane target and Terraform/Coder shape are written.
- The repository artifacts for the Kata path and later network/notebook gates are drafts or repo-only artifacts.
- No Kubernetes control plane was reachable from the working machine; `kubectl` pointed at Colima and the API was refused; Colima startup timed out.
- No Kata worker, verified NetworkPolicy enforcement, deployed Coder, deployed JupyterHub, notebook pod or production secrets path had been provisioned.
- Boot-time harness correctly reports `no cluster`; the database-backed generator cannot complete without `DATABASE_URL`.
- Static guards and CI/pre-push wiring may exist in the repository, but must be re-run against the current commit and checked rather than assumed.

This work order does not change those facts. It defines how to proceed and what evidence is required. **Do not report Gate 2, Gate 3 or Gate 4 as live/complete until the dated tests above pass in the approved environment.**

---

## 16. First implementation sprint — exact execution checklist

The engineering team should execute in this order:

1. Read the actual repository versions of `docs/ARCHITECTURE.md`, `docs/API.md`, `docs/GAPS.md`, `docs/IMPLEMENTATION_PLAN.md`, all listed `k8s/` artifacts, the guard, the adversarial harness and the current CI/pre-push files. Do not assume the supplied target accurately describes the current checkout.
2. Create a short discrepancy report: target requirement, current file/line, gap, proposed change, test. Do not rewrite files that already satisfy the target.
3. Resolve RuntimeClass naming in the target/template: chart-managed name versus the stated `kata` alias.
4. Resolve Coder control-plane connectivity and JupyterHub tenancy/namespace model.
5. Make the blocklist ConfigMap consumed by a real proxy/controller; add a CI check that fails if it is unused.
6. Implement and test the static guard and negative fixtures.
7. Align workspace Pod YAML, Coder Terraform and notebook Pod YAML to one shared invariant checklist.
8. Align CNI policy manifests with the actual namespace labels and the proxy architecture. No `0.0.0.0/0` or `::/0` egress rule for untrusted workloads.
9. Disable JupyterHub broad egress flags in the pinned chart values and inspect rendered NetworkPolicies.
10. Implement/verify typed API lifecycle and profile generator contracts, including tenant mapping and idempotency.
11. Run repo-only checks and capture the commit SHA and results.
12. Stop before infrastructure provisioning until owner pre-flight requirements are recorded. Once approved, continue Gate 2, then Gate 3, then Gate 4 in order.

**Sprint completion means the repository is coherent, guarded and testable. It does not mean Buffr Sandbox is production deployed.**
