// The UPSTREAM_* variable to service table, shared by the browser tests and the route contract runner, so a service added to the table
// is reachable in both.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** Gateway upstream variable (without UPSTREAM_) to the service that answers it. */
const UPSTREAMS: Record<string, string> = {
  IDENTITY: "identity-service", INSTITUTIONS: "institution-service", OIDC: "oidc-service", AIS: "ais-service", PIS: "pis-service",
  COF: "cof-service", COP: "cop-service", NAMCLEAR: "namclear-service", NISS: "niss-service", KEYS: "key-management-service",
  NPRS: "nprs-simulator-service", NSA: "nsa-simulator-service", IPS: "ips-service", LEDGER: "ledger-service", RISK: "risk-service",
  DISPUTE: "dispute-service", POLICY: "policy-service", CARD: "card-service", EMONEY: "emoney-service", CHANNEL: "channel-service",
  ECONOMICS: "economics-service", BANK: "bank-simulator-service", LIFECYCLE: "sandbox-lifecycle-service", OBSERVATION: "observation-deck-service",
  SYNTHETIC: "synthetic-data-service", MARKETPLACE: "marketplace-service", WORKSPACES: "workspace-service", AUDIT: "audit-service",
  NOTIFICATIONS: "notification-service", NAMQR: "qr-service", DLT: "distributed-ledger-sandbox-service", ML: "ml-sandbox-service",
  TOKENISATION: "tokenisation-sandbox-service", PKI: "pki-service", CERTIFICATES: "certificate-service", ESIGNATURES: "esignature-service",
  ATM: "atm-service", INFRASTRUCTURE: "infrastructure-service", TAX: "tax-administration-service", CUSTOMS: "customs-service",
  RECONCILIATION: "reconciliation-service", BUFFR_REGLENS: "reglens-service", DIGITAL_ID: "digital-id-service", E_INVOICING: "e-invoicing-service",
  FINANCIAL_INTELLIGENCE: "financial-intelligence-service", FRAMEWORK_REGISTER: "framework-register-service", NPS_ROADMAP: "nps-roadmap-service",
  PROOF_OF_LIFE: "proof-of-life-service", REGULATORS: "regulator-workflow-service", REGULATORY_STATUS: "regulatory-status-service",
  SADC_RTGS: "sadc-rtgs-service", BIPA: "bipa-simulator-service", GOVERNANCE: "governance-service", CONSENTS: "consent-service",
};

/** The gateway path prefix a page calls (`/lifecycle/...`) to the service behind it. `ob` is the OpenID provider; `health` is the gateway itself. */
export function serviceOfPrefix(prefix: string): string | null {
  if (prefix === "health") return null;
  const key = prefix === "ob" ? "OIDC" : prefix.toUpperCase().replace(/-/g, "_");
  return UPSTREAMS[key] ?? null;
}

/** Upstream variables for the services in a stack, each pointing at that service's port (resolved when the stack starts). Services not in the set stay unreachable on purpose. */
export function upstreamEnvFor(services: readonly string[]): Record<string, string> {
  const set = new Set(services);
  return Object.fromEntries(Object.entries(UPSTREAMS).filter(([, svc]) => set.has(svc)).map(([k, svc]) => [`UPSTREAM_${k}`, `http://127.0.0.1:{${svc}}`]));
}

/** The services a service calls directly, read from the UPSTREAM_* variables its source uses. One level only: a request reaches these, not the whole chain. */
export function directDeps(root: string, service: string): string[] {
  const dir = join(root, "apps", service, "src");
  const found = new Set<string>();
  for (const f of readdirSync(dir).filter((n) => n.endsWith(".ts") && !n.endsWith(".test.ts"))) {
    for (const m of readFileSync(join(dir, f), "utf8").matchAll(/UPSTREAM_([A-Z_]+)/g)) {
      const dep = UPSTREAMS[m[1]!];
      if (dep && dep !== service) found.add(dep);
    }
  }
  return [...found];
}
