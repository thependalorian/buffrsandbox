#!/usr/bin/env node
/** Self-test for workspace compute helpers (honesty + J164/J165 signals). */
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const r = spawnSync(
  "npx",
  [
    "tsx",
    "-e",
    `
    import {
      hasRealCompute,
      hasTerminalCompute,
      hasNotebookCompute,
      idleWarnDue,
      responseHasFaultSignal,
    } from './apps/web/lib/workspace-compute.ts';

    const computeCases = [
      [{}, false],
      [{ endpoint_url: 'http://127.0.0.1:9' }, false],
      [{ container_id: 'abc' }, false],
      [{ container_id: 'abc', endpoint_url: 'http://127.0.0.1:9' }, true],
      [{ container_id: null, endpoint_url: 'http://x' }, false],
    ];
    for (const [w, want] of computeCases) {
      const got = hasRealCompute(w);
      if (got !== want) {
        console.error('hasRealCompute fail', w, 'got', got, 'want', want);
        process.exit(1);
      }
    }

    if (!hasTerminalCompute({ container_id: 'c', terminal_endpoint_url: 'http://127.0.0.1:1' })) {
      console.error('hasTerminalCompute expected true');
      process.exit(1);
    }
    if (hasTerminalCompute({ container_id: 'c' })) {
      console.error('hasTerminalCompute expected false without url');
      process.exit(1);
    }
    if (!hasNotebookCompute({ notebook_container_id: 'n', notebook_endpoint_url: 'http://j' })) {
      console.error('hasNotebookCompute expected true');
      process.exit(1);
    }
    if (hasNotebookCompute({ notebook_endpoint_url: 'http://j' })) {
      console.error('hasNotebookCompute expected false without container');
      process.exit(1);
    }

    if (!idleWarnDue({ idle_warned_at: new Date().toISOString() })) {
      console.error('idleWarnDue expected true when idle_warned_at set');
      process.exit(1);
    }
    const recent = new Date(Date.now() - 60_000).toISOString();
    if (idleWarnDue({ last_active_at: recent, idle_timeout_minutes: 60 })) {
      console.error('idleWarnDue expected false early in window');
      process.exit(1);
    }
    const late = new Date(Date.now() - 55 * 60_000).toISOString();
    if (!idleWarnDue({ last_active_at: late, idle_timeout_minutes: 60 })) {
      console.error('idleWarnDue expected true near end of window');
      process.exit(1);
    }

    if (!responseHasFaultSignal({ error: 'consent_expired', message: 'x' })) {
      console.error('responseHasFaultSignal expected true for fault error');
      process.exit(1);
    }
    if (!responseHasFaultSignal({ error_behavior: 'timeout' })) {
      console.error('responseHasFaultSignal expected true for error_behavior');
      process.exit(1);
    }
    if (responseHasFaultSignal({ ok: true })) {
      console.error('responseHasFaultSignal expected false');
      process.exit(1);
    }

    console.log('ok: workspace-compute', computeCases.length, 'hasRealCompute + terminal/notebook/idle/fault cases');
  `,
  ],
  { cwd: root, encoding: "utf8", env: process.env },
);
if (r.status !== 0) {
  process.stderr.write(r.stderr || r.stdout || "workspace-compute selftest failed\n");
  process.exit(r.status || 1);
}
process.stdout.write(r.stdout);

// Static contract: four-mode rail, no console tab, container specs hardened and loopback only.
import { readFileSync } from "node:fs";
const rail = readFileSync(path.join(root, "apps/web/components/workspace-shell.tsx"), "utf8");
const specSrc = readFileSync(path.join(root, "apps/workspace-service/src/compute-spec.ts"), "utf8");
/** Returns the list of contract violations in the two sources; empty means the contract holds. */
function violations(railSrc, spec) {
  const out = [];
  const modeType = railSrc.match(/export type WorkspaceMode = ([^;]+);/);
  if (!modeType) out.push("WorkspaceMode type missing");
  else {
    const modes = [...modeType[1].matchAll(/"(\w+)"/g)].map((m) => m[1]).join(",");
    if (modes !== "vdi,code,notebook,playground") out.push(`mode rail is ${modes}`);
  }
  for (const needle of ["CapDrop: ['ALL']", "no-new-privileges", "PidsLimit", "Healthcheck: ideHealthcheck"]) {
    if (!spec.includes(needle)) out.push(`compute-spec lacks ${needle}`);
  }
  // Per-workspace network: internal unless the operator opted into open egress, and every object labelled.
  if (!spec.includes("Internal: !allowOpenEgress")) out.push("workspace network is not internal by default");
  // Nothing is published on the host: the ingress is the only way in.
  if (/PortBindings|HostPort/.test(spec)) out.push("compute-spec publishes a port on the host");
  if ((spec.match(/Labels: labels\(ws, '/g) || []).length < 4) out.push("a container spec has no workspace label");
  if (/HostIp: '0\.0\.0\.0'|Binds:|Mounts:/.test(spec)) out.push("compute-spec binds all interfaces or mounts a volume");
  if (/:latest['"]/.test(spec)) out.push("compute-spec uses a floating :latest image");
  return out;
}
const fail = (m) => {
  process.stderr.write(`workspace-compute contract fail: ${m}\n`);
  process.exit(1);
};
const real = violations(rail, specSrc);
if (real.length) fail(real.join("; "));

// Mutation proof: each injected bad case in a scratch copy must make the contract check fail.
// The bad strings are assembled from parts so this file never holds a floating-tag image literal.
const mutations = [
  ["missing CapDrop", rail, specSrc.replaceAll("CapDrop: ['ALL']", "")],
  ["floating image tag", rail, `${specSrc}\nconst bad = 'img:${"lat"}est';\n`],
  ["all-interface bind", rail, `${specSrc}\nconst b = { HostIp: '${["0", "0", "0", "0"].join(".")}' };\n`],
  ["extra mode", rail.replace('"playground"', '"playground" | "console"'), specSrc],
  ["network not internal", rail, specSrc.replace("Internal: !allowOpenEgress", "Internal: false")],
  ["published port", rail, `${specSrc}\nconst p = { PortBindings: {} };\n`],
  ["unlabelled container", rail, specSrc.replace("Labels: labels(ws, 'notebook'),", "")],
];
for (const [name, r, sp] of mutations) {
  if (violations(r, sp).length === 0) fail(`mutation not caught: ${name}`);
}
process.stdout.write(`ok: workspace-compute contract (4 modes, hardened specs, no published ports, per-workspace internal network, pinned images, ${mutations.length} mutations caught)\n`);
