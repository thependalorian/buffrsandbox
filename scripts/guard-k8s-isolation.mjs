#!/usr/bin/env node
/**
 * Guard: K8s isolation invariants for untrusted compute.
 *
 * Checks every file under k8s/ that declares a Pod with
 * `runtimeClassName: kata`. For each such pod the guard asserts the
 * invariants that the repo documents for untrusted workspace and notebook
 * workloads:
 *
 * - `runtimeClassName: kata`
 * - host namespace isolation off: `hostNetwork`, `hostPID`, `hostIPC` false
 * - pod-level `automountServiceAccountToken: false`
 * - a dedicated `serviceAccountName` whose ServiceAccount also has
 *   `automountServiceAccountToken: false` and lives next to k8s/
 * - `enableServiceLinks: false`
 * - pod `securityContext` with `runAsNonRoot: true` and
 *   `seccompProfile.type: RuntimeDefault`
 * - every container has `securityContext.privileged: false`
 * - every container has `securityContext.allowPrivilegeEscalation: false`
 * - every container has `securityContext.readOnlyRootFilesystem: true` **with**
 *   writable `volumeMounts` for `/tmp` **and** `/home/coder` (or
 *   `/home/jovyan` for notebook pods)
 * - every container has `securityContext.capabilities.drop: [ALL]`
 * - `imagePullPolicy: Always`
 * - empty `env` on the first container (no platform credentials in the pod)
 * - no `docker.sock` anywhere in the file
 * - the pod's namespace has a `NetworkPolicy` in k8s/ whose `metadata.namespace`
 *   matches the pod namespace
 *
 * The guard also checks:
 * - RuntimeClass files set `scheduling.nodeSelector` and `overhead.podFixed`
 * - NetworkPolicy files match a real untrusted pod namespace in k8s/
 *
 * This is a CI- and hook-runnable ratchet. It does not need a cluster. It fails
 * when a file claims Kata but would crash at runtime, bypass the API, or leave
 * egress uncontrolled.
 *
 * Exit codes:
 *   0 - no findings
 *   1 - one or more findings
 *
 * Usage:
 *   node scripts/guard-k8s-isolation.mjs
 */

import { readFileSync, readdirSync } from "node:fs";
import { join, relative, parse } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

const HERE = parse(fileURLToPath(import.meta.url)).dir;
const PROJECT_ROOT = join(HERE, "..");
const K8S_DIR = join(PROJECT_ROOT, "k8s");

function sha256(text) {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

function readYAML(text) {
  const splitter = /^---\s*$/gm;
  const chunks = text.split(splitter).map((chunk) => chunk.trim()).filter(Boolean);
  return chunks.map((chunk) => {
    const lines = chunk.split("\n");
    const stack = [{ node: {}, indent: -1 }];

    for (const raw of lines) {
      const line = raw;
      if (line.trimStart() === "" || line.trimStart().startsWith("#")) continue;
      const indent = line.search(/\S/);
      if (indent < 0) continue;
      while (stack.length - 1 > 0 && stack[stack.length - 1].indent >= indent) {
        stack.pop();
      }
      const trimmed = line.trimStart();
      const parent = stack[stack.length - 1].node;      // List item: "- key: value" or "- key:"
      if (trimmed.startsWith("- ")) {
        const rest = trimmed.slice(2);
        const colonIdx = rest.indexOf(":");

        // The current stack entry was pushed when its parent key was created.
        // That parent key (recorded as pendingListKey on the current entry) is the
        // one that should become the array we push list items into.
        const curEntry = stack[stack.length - 1];
        const pendingKey = curEntry && curEntry.pendingListKey != null
          ? curEntry.pendingListKey
          : null;
        // Parent is the node one level up (the one that holds pendingKey).
        const parentOfPending = stack.length >= 2 ? stack[stack.length - 2].node : null;

        if (pendingKey != null && parentOfPending && !Array.isArray(parentOfPending[pendingKey])) {
          parentOfPending[pendingKey] = [];
        }
        const targetArr = (pendingKey != null && parentOfPending && Array.isArray(parentOfPending[pendingKey]))
          ? parentOfPending[pendingKey]
          : null;

        if (targetArr) {
          if (colonIdx >= 0) {
            const itemKey = rest.slice(0, colonIdx).trim();
            const itemVal = rest.slice(colonIdx + 1).trim();
            const child = {};
            if (itemVal === "" || itemVal === "{" || itemVal === "[" || itemVal.endsWith(":")) {
              targetArr.push(child);
              stack.push({ node: child, indent, pendingListKey: itemKey });
            } else {
              const clean = itemVal.replace(/^["']|['"]$/g, "").trim();
              child[itemKey] = clean;
              targetArr.push(child);
              // Push stack entry so subsequent indented keys land in this child.
              stack.push({ node: child, indent, pendingListKey: itemKey });
            }
          } else {
            // Bare scalar list item
            const clean = rest.replace(/^["']|['"]$/g, "").trim();
            targetArr.push(clean || {});
          }
          continue;
        }

        // No pending list key: treat as a map key with a sub-map or scalar.
        if (colonIdx >= 0) {
          const itemKey = rest.slice(0, colonIdx).trim();
          const itemVal = rest.slice(colonIdx + 1).trim();
          if (itemVal === "" || itemVal === "{" || itemVal === "[" || itemVal.endsWith(":")) {
            const child = {};
            parent[itemKey] = child;
            stack.push({ node: child, indent });
          } else {
            parent[itemKey] = itemVal.replace(/^["']|['"]$/g, "").trim();
          }
        } else {
          // Bare "- scalar" at map level: ignore (should not happen in our YAML).
        }
        continue;
      }

      const key = trimmed.split(":")[0].trim();
      const value =
        trimmed.includes(":")
          ? trimmed.split(":").slice(1).join(":").trim()
          : "";
      if (value === "" || value === "{" || value === "[" || value.endsWith(":")) {
        const child = {};
        parent[key] = child;
        // Record that this key may hold a list, so a following "- " line can
        // convert it to an array before pushing items.
        stack.push({ node: child, indent, pendingListKey: key });
      } else {
        const cleaned = value.replace(/^["']|['"]$/g, "").trim();
        parent[key] = cleaned;
      }
    }
    return stack[0].node;
  });
}

function findFiles(dir, exts) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...findFiles(p, exts));
    } else if (entry.isFile()) {
      const ext = parse(p).ext;
      if (exts.includes(ext)) out.push(p);
    }
  }
  return out;
}

function scalar(root, ...keys) {
  let cur = root;
  for (const k of keys) {
    if (!cur || typeof cur !== "object") return undefined;
    cur = cur[k];
  }
  if (cur === undefined || cur === null) return undefined;
  const raw = String(cur).replace(/^["']|['"]$/g, "").trim();
  if (raw === "true") return true;
  if (raw === "false") return false;
  if (raw === "null") return null;
  if (/^-?\d+$/.test(raw)) return Number(raw);
  if (/^-?\d+\.\d+$/.test(raw)) return Number(raw);
  // Try to parse JSON array or object literals that the hand-rolled parser
  // treated as scalars (e.g. ["ALL"] or {"key":"value"}).
  if ((raw.startsWith("[") && raw.endsWith("]")) || (raw.startsWith("{") && raw.endsWith("}"))) {
    try {
      return JSON.parse(raw);
    } catch {
      // not valid JSON; fall through to return raw
    }
  }
  return raw;
}

function isMap(value) {
  return value && typeof value === "object" && !Array.isArray(value);
}

function readmeText() {
  try {
    return readFileSync(join(K8S_DIR, "README.md"), "utf8");
  } catch {
    return "";
  }
}

const problems = [];
const files = findFiles(K8S_DIR, [".yaml"]);
const podFiles = [];
const policyByNs = new Map();
const runtimeClassFiles = [];

for (const file of files) {
  let parsed;
  try {
    parsed = readYAML(readFileSync(file, "utf8"));
  } catch (err) {
    problems.push([file, `YAML parse issue: ${err.message}`]);
    continue;
  }

  for (const doc of parsed) {
    if (!isMap(doc)) continue;

    if (scalar(doc, "kind") === "Pod" && scalar(doc, "spec", "runtimeClassName") === "kata") {
      podFiles.push([file, doc]);
    } else if (scalar(doc, "kind") === "NetworkPolicy") {
      const ns =
        scalar(doc, "metadata", "namespace") ||
        scalar(doc, "spec", "namespace") ||
        "default";
      policyByNs.set(ns, file);
    } else if (scalar(doc, "kind") === "RuntimeClass") {
      runtimeClassFiles.push([file, doc]);
    }
  }
}

for (const [file, doc] of podFiles) {
  const issues = [];

  const spec = doc.spec || {};

  if (scalar(doc, "spec", "runtimeClassName") !== "kata") {
    issues.push("runtimeClassName must be kata");
  }

  if (scalar(spec, "hostNetwork") !== false) {
    issues.push("hostNetwork must be false");
  }
  if (scalar(spec, "hostPID") !== false) {
    issues.push("hostPID must be false");
  }
  if (scalar(spec, "hostIPC") !== false) {
    issues.push("hostIPC must be false");
  }

  if (scalar(spec, "automountServiceAccountToken") !== false) {
    issues.push("pod automountServiceAccountToken must be false");
  }

  if (scalar(spec, "enableServiceLinks") !== false) {
    issues.push("enableServiceLinks must be false");
  }

  const podSec = spec.securityContext || {};
  if (!isMap(podSec)) {
    issues.push("pod securityContext must be present");
  } else {
    if (scalar(podSec, "runAsNonRoot") !== true) {
      issues.push("pod runAsNonRoot must be true");
    }
    if (scalar(podSec, "seccompProfile", "type") !== "RuntimeDefault") {
      issues.push("pod seccompProfile.type must be RuntimeDefault");
    }
  }

  const saName = scalar(spec, "serviceAccountName");
  if (!saName) {
    issues.push("must set serviceAccountName");
  } else {
    const saFile = join(K8S_DIR, `serviceaccount-${saName}.yaml`);
    let saDoc;
    try {
      saDoc = readYAML(readFileSync(saFile, "utf8"))[0] || {};
    } catch {
      issues.push(`paired ServiceAccount ${saFile} not found next to k8s/`);
      saDoc = null;
    }
    if (saDoc && scalar(saDoc, "automountServiceAccountToken") !== false) {
      issues.push(
        `paired ServiceAccount ${saFile} must set automountServiceAccountToken: false`,
      );
    }
  }

  const containers = Array.isArray(spec.containers)
    ? spec.containers.filter(isMap)
    : [];
  if (containers.length === 0) {
    issues.push("no containers found");
  }

  for (const c of containers) {
    const name = scalar(c, "name") || "?";
    const sc = c.securityContext || {};

    if (!isMap(sc)) {
      issues.push(`container ${name}: securityContext must be present`);
      continue;
    }

    if (scalar(sc, "privileged") !== false) {
      issues.push(`container ${name}: privileged must be false`);
    }
    if (scalar(sc, "allowPrivilegeEscalation") !== false) {
      issues.push(
        `container ${name}: allowPrivilegeEscalation must be false`,
      );
    }
    if (scalar(sc, "readOnlyRootFilesystem") !== true) {
      issues.push(
        `container ${name}: readOnlyRootFilesystem must be true`,
      );
    } else {
      const mounts = Array.isArray(c.volumeMounts)
        ? c.volumeMounts.filter(isMap)
        : [];
      const mountPaths = mounts.map((m) => scalar(m, "mountPath")).filter(
        Boolean,
      );
      const needsHome = scalar(c, "image")?.includes("code-server")
        ? "/home/coder"
        : "/home/jovyan";
      if (!mountPaths.includes("/tmp")) {
        issues.push(`container ${name}: readOnlyRootFilesystem needs writable /tmp`);
      }
      if (!mountPaths.includes(needsHome)) {
        issues.push(
          `container ${name}: readOnlyRootFilesystem needs writable ${needsHome}`,
        );
      }
    }

    const drop = scalar(sc, "capabilities", "drop");
    if (!drop && drop !== false && drop !== 0) {
      issues.push(`container ${name}: capabilities.drop must be present`);
    } else {
      const list = Array.isArray(drop) ? drop : [drop];
      if (!list.includes("ALL")) {
        issues.push(`container ${name}: capabilities.drop must include ALL`);
      }
    }

    if (scalar(c, "imagePullPolicy") !== "Always") {
      issues.push(`container ${name}: imagePullPolicy must be Always`);
    }

    const firstEnv = Array.isArray(c.env) ? c.env : [];
    if (firstEnv.length !== 0) {
      issues.push(`container ${name}: env must be empty on untrusted pods`);
    }
  }

  if (readFileSync(file, "utf8").includes("docker.sock")) {
    issues.push("file contains docker.sock — forbidden");
  }

  const ns =
    scalar(doc, "metadata", "namespace") ||
    scalar(spec, "namespace") ||
    "workspace-demo";
  if (!policyByNs.has(ns)) {
    issues.push(
      `no NetworkPolicy found for namespace ${ns} in k8s/`,
    );
  }

  if (issues.length) {
    problems.push([file, issues]);
  }
}

for (const [file, doc] of runtimeClassFiles) {
  const issues = [];
  if (!isMap(doc.scheduling) || !isMap(doc.scheduling.nodeSelector)) {
    issues.push("RuntimeClass must set scheduling.nodeSelector");
  } else if (
    !Object.values(doc.scheduling.nodeSelector).some(
      (v) => v === "true" || v === true,
    )
  ) {
    issues.push("RuntimeClass nodeSelector must pin kata nodes");
  }
  if (!isMap(doc.overhead) || !isMap(doc.overhead.podFixed)) {
    issues.push("RuntimeClass must set overhead.podFixed");
  }
  if (issues.length) {
    problems.push([file, issues]);
  }
}

// NetworkPolicy hygiene: every NetworkPolicy in k8s/ should target a
// namespace that actually has an untrusted pod in the repo.
for (const [ns, file] of policyByNs) {
  if (!podFiles.some(([, doc]) => {
    const podNs =
      scalar(doc, "metadata", "namespace") ||
      scalar(doc.spec, "namespace") ||
      "workspace-demo";
    return podNs === ns;
  })) {
    problems.push([
      file,
      `NetworkPolicy for namespace ${ns} has no matching untrusted pod in k8s/`,
    ]);
  }
}

if (!readmeText().includes("NetworkPolicy")) {
  problems.push([
    join(K8S_DIR, "README.md"),
    "k8s/README.md should mention the NetworkPolicy control",
  ]);
}

const checkedPodCount = podFiles.length;
console.log(
  `Checked ${files.length} k8s YAML files; ${checkedPodCount} untrusted pod(s) with runtimeClassName: kata.`,
);

if (problems.length === 0) {
  console.log("k8s isolation guard: no findings");
  process.exit(0);
}

console.log("k8s isolation guard: findings");
for (const [file, issues] of problems) {
  if (Array.isArray(issues)) {
    for (const msg of issues) {
      console.log(`  - ${relative(PROJECT_ROOT, file)}: ${msg}`);
    }
  } else {
    console.log(`  - ${relative(PROJECT_ROOT, file)}: ${issues}`);
  }
}

const baselinePath = join(PROJECT_ROOT, "docs", "quality", "k8s-isolation-baseline.json");
let newOnly = [];
try {
  const existing = JSON.parse(readFileSync(baselinePath, "utf8"));
  for (const [file, issues] of problems) {
    const list = Array.isArray(issues) ? issues : [issues];
    for (const msg of list) {
      const key = `${relative(PROJECT_ROOT, file)}::${msg}`;
      if (!existing[key]) {
        newOnly.push(key);
      }
    }
  }
} catch {}

for (const key of newOnly) {
  console.log(`  NEW: ${key}`);
}

const out = problems
  .map(([file, issues]) => {
    const list = Array.isArray(issues) ? issues : [issues];
    return list.map((msg) => ({
      file: relative(PROJECT_ROOT, file),
      msg,
      sha: sha256(msg),
    }));
  })
  .flat();
console.log(JSON.stringify(out, null, 2));
process.exit(problems.length ? 1 : 0);
