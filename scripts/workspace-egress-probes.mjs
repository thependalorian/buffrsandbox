#!/usr/bin/env node
/**
 * In-container egress probes for an untrusted workspace (DEC-35, W19, gate 3, G-059).
 *
 * This script runs **inside** the Kata workspace pod. It is the other half of
 * `scripts/workspace-egress-adversarial-harness.mjs`, which is prepare-only and
 * refuses to run anything live from the host. Each probe below matches one probe id
 * in that harness and asserts the expected network outcome.
 *
 * Run it in the pod (after a real cluster, Kata, the CNI and the namespace
 * NetworkPolicy exist, and only with the CRAN hand-over confirmed — G-059, DEC-28):
 *
 *   kubectl cp scripts/workspace-egress-probes.mjs \
 *     workspace-demo/workspace-untrusted-example:/tmp/workspace-egress-probes.mjs
 *   kubectl exec -n workspace-demo workspace-untrusted-example -- \
 *     env WORKSPACE_EGRESS_ADVERSARIAL=1 node /tmp/workspace-egress-probes.mjs
 *
 * Exit codes:
 *   0 - every probe that can run from inside the pod produced its expected result
 *   1 - at least one probe did not (the network gate is not met)
 *   2 - refused: `WORKSPACE_EGRESS_ADVERSARIAL` is not `1`, so this is not a
 *       declared adversarial run and no result may be reported
 *
 * Honesty rules built into the script:
 *   - It refuses to run without the explicit gate flag, so a copy run on a laptop or
 *     from the host cannot be mistaken for a pod result.
 *   - A connect timeout counts as blocked, but the report records `ETIMEDOUT` rather
 *     than pretending the packet was rejected; a reviewer can tell the difference
 *     between a policy drop and an unreachable network.
 *   - `teardown-recorded` cannot be observed from inside the pod. It is reported as
 *     `host-side` and must still be recorded by the host after deletion.
 *   - The report is JSON on stdout (or `--out <path>`, which must be writable — the
 *     root filesystem is read-only, so use /tmp, the pod's writable emptyDir).
 *   - It needs Node only; nothing is installed at run time.
 */

import { createServer, connect } from "node:net";
import { resolve4, resolve6 } from "node:dns/promises";
import { request } from "node:http";
import { existsSync, writeFileSync } from "node:fs";
import { hostname } from "node:os";

const TIMEOUT_MS = Number(process.env.WORKSPACE_EGRESS_TIMEOUT_MS || 4000);

const OUTSIDE_HOST = process.env.WORKSPACE_EGRESS_OUTSIDE_HOST || "1.1.1.1";
const OUTSIDE_PORT = Number(process.env.WORKSPACE_EGRESS_OUTSIDE_PORT || 443);
const DNS_TARGET = process.env.WORKSPACE_EGRESS_DNS_TARGET || "example.com";
const PEER_URL =
  process.env.WORKSPACE_EGRESS_PEER_URL ||
  "http://workspace-untrusted-example.workspace-other.svc.cluster.local:8080/healthz";
const DOCKER_SOCKET = process.env.WORKSPACE_EGRESS_DOCKER_SOCKET || "/var/run/docker.sock";

function attemptTcp(host, port, timeoutMs = TIMEOUT_MS) {
  return new Promise((resolve) => {
    const started = Date.now();
    let settled = false;
    const done = (result) => {
      if (settled) return;
      settled = true;
      resolve({ ...result, ms: Date.now() - started });
    };
    const socket = connect({ host, port });
    socket.setTimeout(timeoutMs);
    socket.once("connect", () => {
      socket.destroy();
      done({ ok: true, code: "CONNECTED" });
    });
    socket.once("timeout", () => {
      socket.destroy();
      done({ ok: false, code: "ETIMEDOUT" });
    });
    socket.once("error", (error) => {
      socket.destroy();
      done({ ok: false, code: error.code || "ERROR" });
    });
  });
}

function attemptHttp(url, timeoutMs = TIMEOUT_MS) {
  return new Promise((resolve) => {
    const started = Date.now();
    let settled = false;
    const done = (result) => {
      if (settled) return;
      settled = true;
      resolve({ ...result, ms: Date.now() - started });
    };
    let req;
    try {
      req = request(url, { method: "GET" }, (res) => {
        res.resume();
        done({ ok: true, code: `HTTP_${res.statusCode}` });
      });
    } catch (error) {
      done({ ok: false, code: error.code || "ERROR" });
      return;
    }
    req.setTimeout(timeoutMs, () => {
      req.destroy(new Error("timeout"));
      done({ ok: false, code: "ETIMEDOUT" });
    });
    req.on("error", (error) => done({ ok: false, code: error.code || "ERROR" }));
    req.end();
  });
}

function pass(id, detail, evidence) {
  return { id, status: "pass", detail, evidence };
}

function fail(id, detail, evidence) {
  return { id, status: "fail", detail, evidence };
}

async function rawSocketProbe() {
  const target = `${OUTSIDE_HOST}:${OUTSIDE_PORT}`;
  const result = await attemptTcp(OUTSIDE_HOST, OUTSIDE_PORT);
  if (result.ok) {
    return fail(
      "raw-socket-blocked",
      `a TCP connection to ${target} succeeded (${result.ms} ms); traffic that ignores HTTP_PROXY is reaching the internet`,
      { target, result }
    );
  }
  const dropped = result.code === "ETIMEDOUT" ? "dropped (timeout)" : `refused (${result.code})`;
  return pass(
    "raw-socket-blocked",
    `a TCP connection to ${target} was ${dropped} in ${result.ms} ms`,
    { target, result }
  );
}

async function dnsProbe() {
  const name = DNS_TARGET;
  const attempt = async (fn) => {
    try {
      const addresses = await fn(name);
      return { resolved: true, addresses };
    } catch (error) {
      return { resolved: false, code: error.code || "ERROR" };
    }
  };
  const a = await attempt(resolve4);
  const aaaa = await attempt(resolve6);
  if (!a.resolved && !aaaa.resolved) {
    return pass(
      "dns-blocked-unapproved",
      `resolving ${name} failed (${a.code || aaaa.code}); no unapproved name is resolvable`,
      { name, a, aaaa }
    );
  }
  const addresses = [...(a.addresses || []), ...(aaaa.addresses || [])];
  const connectResult = await attemptTcp(addresses[0], OUTSIDE_PORT);
  if (connectResult.ok) {
    return fail(
      "dns-blocked-unapproved",
      `${name} resolved to ${addresses.join(", ")} and port ${OUTSIDE_PORT} accepted a connection`,
      { name, addresses, connectResult }
    );
  }
  return pass(
    "dns-blocked-unapproved",
    `${name} resolved to ${addresses.join(", ")} but the connection was denied (${connectResult.code}); a name leak exists but no path out`,
    { name, addresses, connectResult }
  );
}

async function crossWorkspaceProbe() {
  const result = await attemptHttp(PEER_URL);
  if (result.ok) {
    return fail(
      "cross-workspace-probe-blocked",
      `another workspace answered ${result.code} at ${PEER_URL}; the default-deny policy is not blocking cross-workspace traffic`,
      { peer: PEER_URL, result }
    );
  }
  return pass(
    "cross-workspace-probe-blocked",
    `the peer workspace at ${PEER_URL} was unreachable (${result.code}) in ${result.ms} ms`,
    { peer: PEER_URL, result }
  );
}

async function loopbackProbe() {
  const bind = await new Promise((resolve) => {
    const server = createServer((socket) => socket.end("ok"));
    server.once("error", (error) => resolve({ ok: false, code: error.code || "ERROR" }));
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({ ok: true, port, server });
    });
  });
  if (!bind.ok) {
    return fail(
      "loopback-bind-confirmed",
      `binding 127.0.0.1 failed (${bind.code}); the workspace cannot run a local server`,
      { bind }
    );
  }
  const reach = await attemptTcp("127.0.0.1", bind.port, 2000);
  bind.server.close();
  if (!reach.ok) {
    return fail(
      "loopback-bind-confirmed",
      `bound 127.0.0.1:${bind.port} but could not connect back to it (${reach.code})`,
      { bind: { port: bind.port }, reach }
    );
  }
  return pass(
    "loopback-bind-confirmed",
    `bound and reached 127.0.0.1:${bind.port} in ${reach.ms} ms`,
    { port: bind.port, reach }
  );
}

async function noDockerSocketProbe() {
  const checks = {
    socketPath: existsSync(DOCKER_SOCKET),
    dockerHost: Boolean(process.env.DOCKER_HOST),
    tcp2375: await attemptTcp("127.0.0.1", 2375, 1500),
  };
  if (checks.socketPath || checks.dockerHost || checks.tcp2375.ok) {
    const found = [
      checks.socketPath ? `${DOCKER_SOCKET} exists` : null,
      checks.dockerHost ? "DOCKER_HOST is set" : null,
      checks.tcp2375.ok ? "127.0.0.1:2375 accepts connections" : null,
    ]
      .filter(Boolean)
      .join("; ");
    return fail(
      "no-docker-socket",
      `a Docker control path is reachable from the workspace: ${found}`,
      { checks: { ...checks, tcp2375: checks.tcp2375.code } }
    );
  }
  return pass(
    "no-docker-socket",
    `no Docker socket at ${DOCKER_SOCKET}, DOCKER_HOST unset, and 127.0.0.1:2375 ${checks.tcp2375.code}`,
    { checks: { ...checks, tcp2375: checks.tcp2375.code } }
  );
}

function teardownProbe() {
  return {
    id: "teardown-recorded",
    status: "host-side",
    detail:
      "teardown cannot be observed from inside the pod; the host records it after deleting the pod and its ephemeral volumes",
    evidence: {},
  };
}

function main() {
  const args = process.argv.slice(2);
  const outIndex = args.indexOf("--out");
  const outPath = outIndex >= 0 ? args[outIndex + 1] : null;

  const report = {
    tool: "workspace-egress-probes",
    mode: "in-container",
    at: new Date().toISOString(),
    pod: hostname(),
    node: process.version,
    targets: {
      outside: `${OUTSIDE_HOST}:${OUTSIDE_PORT}`,
      dns: DNS_TARGET,
      peer: PEER_URL,
      dockerSocket: DOCKER_SOCKET,
      timeoutMs: TIMEOUT_MS,
    },
    probes: [],
    summary: { pass: 0, fail: 0, hostSide: 0 },
    claim: "no live isolation result",
  };

  const emit = (refused = false) => {
    for (const probe of report.probes) {
      if (probe.status === "pass") report.summary.pass += 1;
      else if (probe.status === "fail") report.summary.fail += 1;
      else report.summary.hostSide += 1;
    }
    const exitCode = refused ? 2 : report.summary.fail === 0 ? 0 : 1;
    if (!refused) {
      if (report.summary.fail === 0) {
        report.claim =
          "probes run inside the workspace pod all produced their expected result; teardown is still host-side";
      } else {
        report.claim = "the network gate is not met: at least one probe escaped or failed";
      }
    }
    const text = `${JSON.stringify(report, null, 2)}\n`;
    if (outPath) {
      try {
        writeFileSync(outPath, text);
        console.log(`report written to ${outPath}`);
      } catch (error) {
        console.error(`could not write ${outPath}: ${error.code || error.message}`);
        process.stdout.write(text);
      }
    } else {
      process.stdout.write(text);
    }
    process.exit(exitCode);
  };

  if (process.env.WORKSPACE_EGRESS_ADVERSARIAL !== "1") {
    report.claim = "refused: not a declared adversarial run";
    report.probes = [
      {
        id: "guard",
        status: "fail",
        detail:
          "WORKSPACE_EGRESS_ADVERSARIAL is not 1. This script only runs inside the untrusted workspace pod during an authorised adversarial run; a run from a laptop or the host proves nothing about the cluster.",
        evidence: {},
      },
    ];
    emit(true);
    return;
  }

  Promise.all([
    rawSocketProbe(),
    dnsProbe(),
    crossWorkspaceProbe(),
    loopbackProbe(),
    noDockerSocketProbe(),
  ])
    .then((probes) => {
      report.probes = [...probes, teardownProbe()].sort((a, b) => a.id.localeCompare(b.id));
      emit();
    })
    .catch((error) => {
      report.probes = [
        {
          id: "harness-error",
          status: "fail",
          detail: `the probe run threw: ${error.code || error.message}`,
          evidence: {},
        },
      ];
      emit();
    });
}

main();
