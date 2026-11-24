#!/usr/bin/env node
/**
 * Generate JupyterHub + KubeSpawner values from notebook_profile rows.
 *
 * This is the draft generator for the notebook tier (DEC-35, W19 gate 4). It exists
 * so the notebook pod config layer is derived from the notebook_profile model, not
 * hand-copied. The real implementation reads notebook_profile and ml_feature_manifest
 * from the database and emits the profileList and pod override shape that
 * k8s/jupyterhub-values.yaml documents.
 *
 * Without DATABASE_URL this generator cannot read the rows, so it stays a stub and
 * exits 2 with a reason. Without a cluster it cannot validate the emitted pod through
 * the guard.
 *
 * Exit codes:
 *   0 - generated values (when a database is available and the rows are present)
 *   1 - the environment is misconfigured in a way that would emit wrong values
 *   2 - no database is available, or the generator is asked to run before the model
 *      is provisioned
 *
 * Current state: stub. No DATABASE_URL is available in this session, and no
 * notebook_profile / ml_feature_manifest has been provisioned for the generator to
 * read. The fixed credit-risk-basic stand-in stays labelled as a stand-in (G-062)
 * until a real Jupyter pod is provisioned and healthy.
 */

import { readFileSync, writeFileSync } from "node:fs";
import { join, parse } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = parse(fileURLToPath(import.meta.url)).dir;
const PROJECT_ROOT = join(HERE, "..");
const K8S_DIR = join(PROJECT_ROOT, "k8s");
const OUT_PATH = join(K8S_DIR, "jupyterhub-values.generated.yaml");

const DATABASE_URL = process.env.DATABASE_URL;

function sha256(text) {
  // stub
  return "sha256-not-run-without-db";
}

function main() {
  console.log(
    "generate-jupyterhub-values.mjs (draft, DEC-35, W19, gate 4)"
  );
  console.log(
    "This generator derives JupyterHub + KubeSpawner profileList and pod overrides from notebook_profile and ml_feature_manifest."
  );
  console.log("");

  if (!DATABASE_URL) {
    console.log(
      "No DATABASE_URL. The generator cannot read notebook_profile / ml_feature_manifest."
    );
    console.log("Expected exit 2 without a database.");
    console.log("");
    console.log("Honest current state:");
    console.log("  - no database connection");
    console.log("  - no notebook_profile rows read");
    console.log("  - no ml_feature_manifest read");
    console.log("  - no generated values written");
    console.log("  - no Jupyter pod run");
    console.log("  - the credit-risk-basic stand-in stays labelled as a stand-in (G-062)");
    process.exit(2);
  }

  // Real implementation would:
  // 1. Read notebook_profile rows.
  // 2. Read ml_feature_manifest rows for synthetic bundle metadata.
  // 3. Emit profileList entries and pod overrides that satisfy the guard invariants
  //    in scripts/guard-k8s-isolation.mjs.
  // 4. Write OUT_PATH.
  // 5. Run the guard against a rendered notebook pod.
  // 6. Record the dated result in docs/GAPS.md G-083 Evidence and the gate-4 row in
  //    docs/IMPLEMENTATION_PLAN.md W19, and update docs/TESTING.md and docs/SECURITY.md
  //    if the notebook control description needs it.
  console.log(
    "Database is available, but this session did not wire the generator body. Reaching this branch means the stub is partially implemented; the generator still needs the notebook_profile read path and the guard validation step before it can emit real values."
  );
  process.exit(1);
}

main();
