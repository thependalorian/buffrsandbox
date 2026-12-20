// Self-test and mutation proof for simulator-readiness-guard.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadRegister, REQUIRED_SERVICES, scan } from "./simulator-readiness-guard.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "..");

function copyTree(src, dest, rels) {
  for (const rel of rels) {
    const from = path.join(src, rel);
    const to = path.join(dest, rel);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    if (fs.statSync(from).isDirectory()) {
      fs.cpSync(from, to, { recursive: true });
    } else {
      fs.copyFileSync(from, to);
    }
  }
}

const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "sim-ready-"));
try {
  // Minimal apps dirs for required services + one extra simulator.
  for (const svc of REQUIRED_SERVICES) {
    fs.mkdirSync(path.join(scratch, "apps", svc), { recursive: true });
  }
  copyTree(root, scratch, [
    "scripts/data/simulator-readiness.json",
    "db/migrations/0224_dataset_catalogue_and_connection_mode.sql",
    "db/migrations/0225_simulator_readiness_and_connection_mode_semantics.sql",
  ]);

  const clean = scan(scratch);
  if (clean.length) {
    console.error("clean scratch should pass:\n" + clean.join("\n"));
    process.exit(1);
  }

  // Mutation: drop a required service from the register.
  const regPath = path.join(scratch, "scripts/data/simulator-readiness.json");
  const reg = loadRegister(scratch);
  reg.simulators = reg.simulators.filter((s) => s.service !== "niss-service");
  fs.writeFileSync(regPath, JSON.stringify(reg, null, 2));
  const missing = scan(scratch);
  if (!missing.some((h) => /niss-service/.test(h))) {
    console.error("expected missing niss-service finding, got:\n" + missing.join("\n"));
    process.exit(1);
  }

  // Restore and mutate activation claim.
  fs.copyFileSync(path.join(root, "scripts/data/simulator-readiness.json"), regPath);
  const reg2 = loadRegister(scratch);
  reg2.simulators[0].partner_test_active = true;
  fs.writeFileSync(regPath, JSON.stringify(reg2, null, 2));
  const active = scan(scratch);
  if (!active.some((h) => /partner_test or authorised_live as active/.test(h))) {
    console.error("expected active-mode finding, got:\n" + active.join("\n"));
    process.exit(1);
  }

  console.log("simulator-readiness-guard self-test ok");
} finally {
  fs.rmSync(scratch, { recursive: true, force: true });
}
