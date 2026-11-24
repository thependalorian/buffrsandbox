#!/usr/bin/env node
/**
 * Generate JupyterHub + KubeSpawner values and notebook pod specs from
 * `notebook_profile` rows (DEC-35, W19 gate 4).
 *
 * The notebook tier's configuration layer is the database, not a hand-copied file:
 *  - profiles come from `ml_sandbox_sessions.notebook_profile` (the column, not a table);
 *  - the `ml_feature_manifest` `type_definition` domain says how many features each
 *    profile declares and how many are flagged as leakage (available only after
 *    underwriting).
 *
 * This script reads both, renders KubeSpawner `profileList` entries plus one Kata pod
 * spec per profile, and writes them under `k8s/generated/` (gitignored: it is derived
 * from a database that CI does not have). It does not talk to a cluster and does not
 * provision anything.
 *
 * Usage:
 *   DATABASE_URL=postgres://... node scripts/generate-jupyterhub-values.mjs
 *   DATABASE_URL=postgres://... node scripts/generate-jupyterhub-values.mjs --out-dir /tmp/notebooks
 *
 * Then check the rendered pods against the isolation ratchet:
 *   node scripts/guard-k8s-isolation.mjs
 *
 * Exit codes:
 *   0 - values and pod specs written
 *   1 - the database answered but cannot produce correct values (missing schema or no
 *       `notebook_profile` values at all)
 *   2 - no database is available (`DATABASE_URL` unset, or the connection failed)
 *
 * Honesty: a written file is configuration, not a running notebook. Gate 4 still needs
 * gate 3 (network enforcement), a cluster, and a real JupyterHub pod. The fixed
 * `credit-risk-basic` stand-in stays labelled as a stand-in (G-062).
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { join, parse } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const HERE = parse(fileURLToPath(import.meta.url)).dir;
const PROJECT_ROOT = join(HERE, "..");
const DEFAULT_OUT_DIR = join(PROJECT_ROOT, "k8s", "generated");

// Image, namespace and service account are fixed for the tier today. A profile row
// chooses resources and identity; it does not choose where the untrusted pod runs.
const NOTEBOOK_IMAGE = "jupyter/base-notebook:2024-11-09";
const NAMESPACE = "workspace-demo";
const SERVICE_ACCOUNT = "workspace-untrusted";
const DEFAULT_PROFILE = "credit-risk-basic";

// CPU-first resources. GPU profiles are a named pilot decision (G-062), never a default.
const RESOURCES = {
  requests: { cpu: "0.5", memory: "512Mi", "ephemeral-storage": "1Gi" },
  limits: { cpu: "2", memory: "2Gi", "ephemeral-storage": "10Gi" },
};

const SESSION_PROFILES_SQL = `
  SELECT notebook_profile AS profile, count(*)::int AS sessions
  FROM ml_sandbox_sessions
  WHERE deleted_at IS NULL AND notebook_profile IS NOT NULL
  GROUP BY 1
  ORDER BY 1`;

const MANIFEST_PROFILES_SQL = `
  SELECT metadata->>'notebook_profile' AS profile,
         count(*)::int AS features,
         count(*) FILTER (WHERE metadata->>'available_at_underwriting' = 'false')::int AS leakage_features
  FROM type_definition
  WHERE domain = 'ml_feature_manifest'
    AND active = true
    AND metadata ? 'notebook_profile'
  GROUP BY 1
  ORDER BY 1`;

function yamlScalar(value) {
  if (value === null || value === undefined) return "null";
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "number") return String(value);
  const text = String(value);
  if (text === "") return '""';
  if (/^(true|false|null|yes|no|on|off|~)$/i.test(text)) return JSON.stringify(text);
  if (/^-?\d+(\.\d+)?$/.test(text)) return JSON.stringify(text);
  if (/^[A-Za-z0-9_][A-Za-z0-9 _./-]*$/.test(text) && !text.endsWith(" ")) return text;
  return JSON.stringify(text);
}

function isEmptyContainer(value) {
  return Array.isArray(value) ? value.length === 0 : Object.keys(value).length === 0;
}

/** Emit block-style YAML lines for a plain JS value. Deterministic, no dependency. */
function yamlLines(value, indent = 0) {
  const pad = " ".repeat(indent);

  if (Array.isArray(value)) {
    if (value.length === 0) return [`${pad}[]`];
    const lines = [];
    for (const item of value) {
      if (item && typeof item === "object" && !Array.isArray(item)) {
        const sub = yamlLines(item, indent + 2);
        lines.push(`${pad}- ${sub[0].slice(indent + 2)}`);
        lines.push(...sub.slice(1));
      } else {
        lines.push(`${pad}- ${yamlScalar(item)}`);
      }
    }
    return lines;
  }

  if (value && typeof value === "object") {
    const entries = Object.entries(value);
    if (entries.length === 0) return [`${pad}{}`];
    const lines = [];
    for (const [key, item] of entries) {
      if (item && typeof item === "object") {
        if (isEmptyContainer(item)) {
          lines.push(`${pad}${key}: ${Array.isArray(item) ? "[]" : "{}"}`);
        } else {
          lines.push(`${pad}${key}:`);
          lines.push(...yamlLines(item, indent + 2));
        }
      } else {
        lines.push(`${pad}${key}: ${yamlScalar(item)}`);
      }
    }
    return lines;
  }

  return [`${pad}${yamlScalar(value)}`];
}

function profileSlug(profile) {
  return profile
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function podForProfile(profile, manifest) {
  const slug = profileSlug(profile);
  const manifestNote = manifest
    ? `${manifest.features} manifest features, ${manifest.leakage_features} flagged as leakage`
    : "no ml_feature_manifest rows for this profile";

  return {
    apiVersion: "v1",
    kind: "Pod",
    metadata: {
      name: `notebook-${slug}`,
      namespace: NAMESPACE,
      labels: {
        sandbox: "notebook",
        workload: "untrusted",
        "notebook-profile": slug,
      },
      annotations: {
        "sandbox.buffr.ai/notebook-profile": profile,
        "sandbox.buffr.ai/feature-manifest": manifestNote,
        "sandbox.buffr.ai/generated-by": "scripts/generate-jupyterhub-values.mjs",
      },
    },
    spec: {
      runtimeClassName: "kata",
      serviceAccountName: SERVICE_ACCOUNT,
      automountServiceAccountToken: false,
      hostNetwork: false,
      hostPID: false,
      hostIPC: false,
      enableServiceLinks: false,
      securityContext: {
        runAsNonRoot: true,
        runAsUser: 1000,
        fsGroup: 2000,
        seccompProfile: { type: "RuntimeDefault" },
      },
      restartPolicy: "Never",
      containers: [
        {
          name: "notebook",
          image: NOTEBOOK_IMAGE,
          imagePullPolicy: "Always",
          securityContext: {
            privileged: false,
            allowPrivilegeEscalation: false,
            readOnlyRootFilesystem: true,
            capabilities: { drop: ["ALL"] },
          },
          volumeMounts: [
            { name: "tmp", mountPath: "/tmp" },
            { name: "home", mountPath: "/home/jovyan" },
            { name: "bundle-cache", mountPath: "/home/jovyan/.cache/bundles" },
          ],
          ports: [{ containerPort: 8888, protocol: "TCP", name: "http" }],
          readinessProbe: { httpGet: { path: "/api", port: 8888 }, initialDelaySeconds: 5 },
          livenessProbe: { httpGet: { path: "/api", port: 8888 } },
          resources: RESOURCES,
        },
      ],
      volumes: [
        { name: "tmp", emptyDir: { sizeLimit: "1Gi" } },
        { name: "home", emptyDir: { sizeLimit: "5Gi" } },
        { name: "bundle-cache", emptyDir: { sizeLimit: "2Gi" } },
      ],
    },
  };
}

function valuesFor(profiles, generatedAt) {
  const profileList = profiles.map((entry, index) => {
    const pod = podForProfile(entry.profile, entry.manifest);
    return {
    display_name: entry.profile,
    description: entry.manifest
      ? `${entry.manifest.features} manifest features, ${entry.manifest.leakage_features} flagged as leakage; synthetic bundles over HTTP, no mounts`
      : "no ml_feature_manifest rows for this profile; synthetic bundles over HTTP, no mounts",
    default: entry.profile === DEFAULT_PROFILE || (index === 0 && !profiles.some((p) => p.profile === DEFAULT_PROFILE)),
    slug: profileSlug(entry.profile),
    kubespawner_override: {
      image: NOTEBOOK_IMAGE,
      image_pull_policy: "Always",
      runtime_class_name: "kata",
      service_account: SERVICE_ACCOUNT,
      automount_service_account_token: false,
      allow_privilege_escalation: false,
      read_only_root_filesystem: true,
      capabilities: { drop: ["ALL"] },
      extra_labels: {
        sandbox: "notebook",
        workload: "untrusted",
        "notebook-profile": profileSlug(entry.profile),
      },
      cpu_guarantee: Number(RESOURCES.requests.cpu),
      cpu_limit: Number(RESOURCES.limits.cpu),
      mem_guarantee: RESOURCES.requests.memory,
      mem_limit: RESOURCES.limits.memory,
      ephemeral_storage_guarantee: RESOURCES.requests["ephemeral-storage"],
      ephemeral_storage_limit: RESOURCES.limits["ephemeral-storage"],
      volumes: (pod.spec.volumes || []).map((volume) => ({
        name: volume.name,
        emptyDir: { sizeLimit: volume.emptyDir.sizeLimit },
      })),
      volume_mounts: pod.spec.containers[0].volumeMounts,
    },
    };
  });

  return {
    hub: {
      config: {
        JupyterHub: { authenticator_class: "oauth2" },
        KubeSpawner: {
          namespace: NAMESPACE,
          service_account: SERVICE_ACCOUNT,
          automount_service_account_token: false,
          image_pull_policy: "Always",
        },
      },
    },
    singleuser: {
      // Rendered from `notebook_profile` rows: one pod per profile, all under Kata.
      profileList,
    },
    proxy: { service: { type: "ClusterIP" } },
    generated: {
      at: generatedAt,
      source: "ml_sandbox_sessions.notebook_profile + type_definition domain ml_feature_manifest",
      pod_specs: profiles.map((entry) => `k8s/generated/notebook-pod-${profileSlug(entry.profile)}.yaml`),
      note: "Configuration only. No cluster, no JupyterHub release and no notebook pod exists; the credit-risk-basic stand-in stays labelled (G-062).",
    },
  };
}

function header(title) {
  return [
    `# ${title}`,
    "#",
    "# Generated by scripts/generate-jupyterhub-values.mjs from notebook_profile rows.",
    "# Do not edit by hand: change the profile rows, or the script, and regenerate.",
    "# Not applied to a cluster: no JupyterHub release and no notebook pod exists yet.",
    "# The fixed credit-risk-basic stand-in stays labelled as a stand-in (G-062).",
    "",
  ];
}

async function readProfiles(client) {
  const sessions = await client.query(SESSION_PROFILES_SQL);
  const manifests = await client.query(MANIFEST_PROFILES_SQL);

  const byProfile = new Map();
  for (const row of sessions.rows) {
    byProfile.set(row.profile, { profile: row.profile, sessions: row.sessions, manifest: null });
  }
  for (const row of manifests.rows) {
    const existing = byProfile.get(row.profile) || { profile: row.profile, sessions: 0, manifest: null };
    existing.manifest = { features: row.features, leakage_features: row.leakage_features };
    byProfile.set(row.profile, existing);
  }
  return [...byProfile.values()].sort((a, b) => a.profile.localeCompare(b.profile));
}

async function main() {
  const args = process.argv.slice(2);
  const outIndex = args.indexOf("--out-dir");
  const outDir = outIndex >= 0 && args[outIndex + 1] ? args[outIndex + 1] : DEFAULT_OUT_DIR;

  console.log("generate-jupyterhub-values.mjs (DEC-35, W19 gate 4)");

  if (!process.env.DATABASE_URL) {
    console.log("No DATABASE_URL. The generator cannot read notebook_profile / ml_feature_manifest.");
    console.log("Nothing written. This is the expected state without a database.");
    process.exit(2);
  }

  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  try {
    await client.connect();
  } catch (error) {
    console.log(`Database not reachable: ${error.code || error.message}. Nothing written.`);
    process.exit(2);
  }

  let profiles;
  try {
    profiles = await readProfiles(client);
  } catch (error) {
    console.log(
      `The database answered but the notebook config layer is not readable: ${error.code || error.message}`
    );
    console.log("Expected tables: ml_sandbox_sessions (notebook_profile) and type_definition (domain ml_feature_manifest).");
    console.log("Nothing written.");
    process.exit(1);
  } finally {
    await client.end();
  }

  if (profiles.length === 0) {
    console.log(
      "No notebook_profile values found in ml_sandbox_sessions and no ml_feature_manifest rows. An empty profileList would be wrong, so nothing was written. Run the seed first."
    );
    process.exit(1);
  }

  const generatedAt = new Date().toISOString();
  const values = valuesFor(profiles, generatedAt);

  mkdirSync(outDir, { recursive: true });

  const valuesPath = join(outDir, "jupyterhub-values.yaml");
  writeFileSync(
    valuesPath,
    [
      ...header("JupyterHub + KubeSpawner values (DEC-35, W19 gate 4)"),
      ...yamlLines(values),
      "",
    ].join("\n")
  );

  const writtenPods = [];
  for (const entry of profiles) {
    const pod = podForProfile(entry.profile, entry.manifest);
    const podPath = join(outDir, `notebook-pod-${profileSlug(entry.profile)}.yaml`);
    writeFileSync(
      podPath,
      [
        ...header(`Notebook pod for notebook_profile "${entry.profile}" (Kata, untrusted)`),
        ...yamlLines(pod),
        "",
      ].join("\n")
    );
    writtenPods.push({ profile: entry.profile, path: podPath, manifest: entry.manifest });
  }

  console.log(`Profiles read: ${profiles.length}`);
  for (const entry of profiles) {
    const manifest = entry.manifest
      ? `${entry.manifest.features} features (${entry.manifest.leakage_features} leakage)`
      : "no manifest rows";
    console.log(`  - ${entry.profile}: ${entry.sessions} session(s), ${manifest}`);
  }
  console.log(`Wrote ${valuesPath}`);
  for (const pod of writtenPods) console.log(`Wrote ${pod.path}`);
  console.log("");
  console.log("Next: node scripts/guard-k8s-isolation.mjs validates every Kata pod under k8s/,");
  console.log("including these rendered ones. A passing guard is still not a running notebook:");
  console.log("gate 4 needs gate 3, a cluster, and a real JupyterHub pod (G-083, G-062).");
}

main().catch((error) => {
  console.error(`generator failed: ${error.code || error.message}`);
  process.exit(1);
});
