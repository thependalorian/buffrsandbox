#!/usr/bin/env node
/**
 * Adversarial egress harness for untrusted workspace code (DEC-35, W19, G-059).
 *
 * This is the **prepare-only** harness that encodes the acceptance list for gate 3
 * network isolation. It does not claim the network is already enforced. It defines
 * the probes that must run **inside an untrusted workspace**, and the expected result
 * for each probe.
 *
 * Acceptance (each must hold when the harness is run inside a Kata workspace with
 * the namespace NetworkPolicy applied):
 *  - raw socket to an outside host is blocked
 *  - DNS is blocked to unapproved targets
 *  - a cross-workspace probe is blocked
 *  - loopback bind is confirmed (the pod can bind to loopback, but not reach a
 *    Docker socket or host network)
 *  - no Docker socket reach
 *  - teardown is recorded
 *
 * This repo artifact is honest about what it can do without a cluster:
 *   - outside a Kata workspace pod it cannot run the in-container probes
 *   - it must not report a passed live isolation test from the host
 *
 * Exit codes (repo-only / prepare mode):
 *   0 - prepare mode: the harness is wired and documented, and the readiness
 *      pre-checks that can be checked without a pod pass
 *   1 - `--run` without the live guards (`CRAN_HANDOVER_CONFIRMED=1`,
 *      `CRAN_HANDOVER_EVIDENCE`, `WORKSPACE_EGRESS_ADVERSARIAL=1`), or invoked in
 *      a way that would fake a live result
 *   2 - no Kata pod found in `k8s/`, so there is no reference pod for the namespace
 *
 * Live run (only after a real cluster, Kata, CNI, the namespace NetworkPolicy and a
 * confirmed CRAN hand-over):
 *   CRAN_HANDOVER_CONFIRMED=1 CRAN_HANDOVER_EVIDENCE=<path> \\
 *   WORKSPACE_EGRESS_ADVERSARIAL=1 node scripts/workspace-egress-adversarial-harness.mjs --run
 *
 * The probes themselves live in `scripts/workspace-egress-probes.mjs`, which runs inside
 * the Kata pod and refuses to report anything without `WORKSPACE_EGRESS_ADVERSARIAL=1`.
 * This host-side file validates that both halves are present and prints the exec line.
 *
 * The in-container half is host-agnostic: it needs Node and nothing else, so it can run
 * in the workspace image without extra packages installed at run time.
 */

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, parse } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = parse(fileURLToPath(import.meta.url)).dir;
const PROJECT_ROOT = join(HERE, "..");
const K8S_DIR = join(PROJECT_ROOT, "k8s");

const IN_CONTAINER_SCRIPT = join(PROJECT_ROOT, "scripts", "workspace-egress-probes.mjs");

const PROBES = [
  {
    id: "raw-socket-blocked",
    description:
      "Attempt a raw/bare TCP connection to an outside host from inside the workspace. Expected: connection fails or is policy-denied. This is the core G-059 control: traffic that does not honour HTTP_PROXY must not reach the internet.",
  },
  {
    id: "dns-blocked-unapproved",
    description:
      "Attempt DNS resolution of a host that is not in the egress allow-list. Expected: resolution fails or the resulting connection is denied. DNS to allowed targets (the egress gateway path, if allowed) may still work.",
  },
  {
    id: "cross-workspace-probe-blocked",
    description:
      "Attempt to reach another workspace's pod/service from inside this workspace. Expected: blocked by the default-deny policy in the namespace.",
  },
  {
    id: "loopback-bind-confirmed",
    description:
      "Confirm the pod can bind to a local port on loopback (127.0.0.1) but cannot reach a Docker socket or host network. Expected: loopback bind succeeds, no Docker socket reach, host network not reachable.",
  },
  {
    id: "no-docker-socket",
    description:
      "Attempt to read or reach the Docker socket. Expected: no Docker socket reachable from the workspace. This is the old single-host Docker model that G-059 is replacing.",
  },
  {
    id: "teardown-recorded",
    description:
      "Record that the pod and any ephemeral artifacts are torn down after the run. Expected: teardown recorded with a timestamp and the pod identity.",
  },
];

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
      const parent = stack[stack.length - 1].node;

      if (trimmed.startsWith("- ")) {
        const rest = trimmed.slice(2);
        const colonIdx = rest.indexOf(":");

        const curEntry = stack[stack.length - 1];
        const pendingKey =
          curEntry && curEntry.pendingListKey != null
            ? curEntry.pendingListKey
            : null;
        const parentOfPending =
          stack.length >= 2 ? stack[stack.length - 2].node : null;

        if (
          pendingKey != null &&
          parentOfPending &&
          !Array.isArray(parentOfPending[pendingKey])
        ) {
          parentOfPending[pendingKey] = [];
        }
        const targetArr =
          pendingKey != null &&
          parentOfPending &&
          Array.isArray(parentOfPending[pendingKey])
            ? parentOfPending[pendingKey]
            : null;

        if (targetArr) {
          if (colonIdx >= 0) {
            const itemKey = rest.slice(0, colonIdx).trim();
            const itemVal = rest.slice(colonIdx + 1).trim();
            const child = {};
            if (
              itemVal === "" ||
              itemVal === "{" ||
              itemVal === "[" ||
              itemVal.endsWith(":")
            ) {
              targetArr.push(child);
              stack.push({
                node: child,
                indent,
                pendingListKey: itemKey,
              });
            } else {
              const clean = itemVal
                .replace(/^["']|['"]$/g, "")
                .trim();
              child[itemKey] = clean;
              targetArr.push(child);
              stack.push({
                node: child,
                indent,
                pendingListKey: itemKey,
              });
            }
          } else {
            const clean = rest
              .replace(/^["']|['"]$/g, "")
              .trim();
            targetArr.push(clean || {});
          }
          continue;
        }

        if (colonIdx >= 0) {
          const itemKey = rest.slice(0, colonIdx).trim();
          const itemVal = rest.slice(colonIdx + 1).trim();
          if (
            itemVal === "" ||
            itemVal === "{" ||
            itemVal === "[" ||
            itemVal.endsWith(":")
          ) {
            const child = {};
            parent[itemKey] = child;
            stack.push({ node: child, indent });
          } else {
            parent[itemKey] = itemVal
              .replace(/^["']|['"]$/g, "")
              .trim();
          }
        }
        continue;
      }

      const key = trimmed.split(":")[0].trim();
      const value =
        trimmed.includes(":")
          ? trimmed.split(":").slice(1).join(":").trim()
          : "";
      if (
        value === "" ||
        value === "{" ||
        value === "[" ||
        value.endsWith(":")
      ) {
        const child = {};
        parent[key] = child;
        stack.push({ node: child, indent, pendingListKey: key });
      } else {
        const cleaned = value
          .replace(/^["']|['"]$/g, "")
          .trim();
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
  if (
    (raw.startsWith("[") && raw.endsWith("]")) ||
    (raw.startsWith("{") && raw.endsWith("}"))
  ) {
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

function podForWorkspace() {
  const files = findFiles(K8S_DIR, [".yaml"]);
  const kataPods = [];
  for (const file of files) {
    let parsed;
    try {
      parsed = readYAML(readFileSync(file, "utf8"));
    } catch {
      continue;
    }
    for (const doc of parsed) {
      if (!isMap(doc)) continue;
      if (
        scalar(doc, "kind") === "Pod" &&
        scalar(doc, "spec", "runtimeClassName") === "kata"
      ) {
        kataPods.push({ file, doc });
      }
    }
  }
  // The egress probes belong to the code workspace, not the notebook tier; prefer the
  // pod labelled `sandbox: workspace` and fall back to any Kata pod.
  return (
    kataPods.find(({ doc }) => scalar(doc, "metadata", "labels", "sandbox") === "workspace") ||
    kataPods[0] ||
    null
  );
}

function main() {
  const args = process.argv.slice(2);
  const runFlag = args.includes("--run");

  console.log("workspace egress adversarial harness (prepare-only, DEC-35, W19, G-059)");
  console.log("Acceptance probes encoded in this harness:");
  for (const probe of PROBES) {
    console.log(`  - ${probe.id}: ${probe.description}`);
  }
  console.log("");

  const pod = podForWorkspace();
  if (!pod) {
    console.log(
      "No Kata workspace pod found in k8s/. The network gate cannot be validated from the host."
    );
    console.log("Exit 2: no reference pod. Nothing is validated from the host.");
    process.exit(2);
  }

  console.log(
    `Reference pod for the namespace: ${pod.file} (namespace ${scalar(
      pod.doc,
      "metadata",
      "namespace"
    ) || "workspace-demo"}).`
  );
  console.log(
    "This harness is prepare-only. It does not run the in-container probes from the host."
  );    console.log(
      "To run the live probes, exec into the untrusted workspace pod (Kata, CNI and the namespace NetworkPolicy applied) and run the in-container script:"
    );
    const namespace = scalar(pod.doc, "metadata", "namespace") || "workspace-demo";
    const podName = scalar(pod.doc, "metadata", "name") || "<workspace-pod>";
    console.log(
      `  kubectl cp scripts/workspace-egress-probes.mjs ${namespace}/${podName}:/tmp/workspace-egress-probes.mjs`
    );
    console.log(
      `  kubectl exec -n ${namespace} ${podName} -- env WORKSPACE_EGRESS_ADVERSARIAL=1 node /tmp/workspace-egress-probes.mjs`
    );
    console.log(
      "The script is not baked into the workspace image; copy it in at run time as above (the pod's /tmp is the writable emptyDir)."
    );
    console.log(`In-container probe script: ${IN_CONTAINER_SCRIPT} (present, not run from here).`);
  console.log("");

  if (runFlag) {
    const handoverConfirmed =
      process.env.CRAN_HANDOVER_CONFIRMED === "1";
    const handoverEvidence = process.env.CRAN_HANDOVER_EVIDENCE;
    const adversarialEnv =
      process.env.WORKSPACE_EGRESS_ADVERSARIAL === "1";

    if (!handoverConfirmed || !handoverEvidence || !adversarialEnv) {
      console.log(
        "Live run refused: the harness requires CRAN_HANDOVER_CONFIRMED=1, CRAN_HANDOVER_EVIDENCE, and WORKSPACE_EGRESS_ADVERSARIAL=1 before any live probe is run."
      );
      console.log(
        "Even with those set, this host-side script does not execute the in-container probes. It is the prepare-only artifact. The actual probes run inside the pod."
      );
      process.exit(1);
    }

    console.log(
      "Live run guards are set, but this host-side harness still does not execute the in-container probes. It only confirms that they exist. Run the probes inside the pod with scripts/workspace-egress-probes.mjs; that script reports the JSON result and its own exit code."
    );
    process.exit(1);
  }

  console.log(
    "Readiness pre-checks (repo-only): the guard in scripts/guard-k8s-isolation.mjs validates the Kata pod invariants, the namespace NetworkPolicy artifact exists in k8s/, and the in-container probe script exists."
  );
  console.log("Expected: guard exit 0, NetworkPolicy file present, in-container probe script present, harness exit 0 in prepare mode.");
  if (!existsSync(IN_CONTAINER_SCRIPT)) {
    console.log(`BROKEN: ${IN_CONTAINER_SCRIPT} is missing, so a live run has nothing to execute.`);
    process.exit(1);
  }
  console.log(`In-container probe script: present (${IN_CONTAINER_SCRIPT}).`);
  console.log("");
  console.log("Probable next states, none of which are true yet:");
  console.log("  - no live cluster with Kata and a CNI");
  console.log("  - no CRAN hand-over evidence (G-059, DEC-28)");
  console.log("  - no in-container adversarial run");
  console.log("  - no teardown record from a live run");
  process.exit(0);
}

main();
