import Link from "next/link";
import { TryItConsole } from "../../components/TryItConsole";

const SERVICES = [
  { prefix: "/ob", name: "oidc-service", desc: "Open banking authorisation server" },
  { prefix: "/ais", name: "ais-service", desc: "Account information" },
  { prefix: "/pis", name: "pis-service", desc: "Payment initiation" },
  { prefix: "/cof", name: "cof-service", desc: "Confirmation of funds" },
  { prefix: "/cop", name: "cop-service", desc: "Confirmation of payee" },
  { prefix: "/tax", name: "tax-administration-service", desc: "Tax administration simulation" },
  { prefix: "/governance", name: "governance-service", desc: "Governance records" },
  { prefix: "/virtual-assets", name: "virtual-asset-compliance-service", desc: "Virtual asset compliance events" },
  { prefix: "/synthetic", name: "synthetic-data-service", desc: "Synthetic data" },
  { prefix: "/workspaces", name: "workspace-service", desc: "Workspaces" },
  { prefix: "/ledger", name: "ledger-service", desc: "Double-entry ledger" },
  { prefix: "/emoney", name: "emoney-service", desc: "Digital cash and CBDC" },
  { prefix: "/compliance-tasks", name: "compliance-task-service", desc: "Compliance tasks and reporting templates" },
  { prefix: "/regulatory-reporting", name: "regulatory-reporting-service", desc: "Regulatory reporting" },
  { prefix: "/buffr-reglens", name: "reglens-service", desc: "RegLens findings and metrics" },
  { prefix: "/pki", name: "pki-service", desc: "PKI accreditation" },
  { prefix: "/certificates", name: "certificate-service", desc: "Digital certificates" },
  { prefix: "/esignatures", name: "esignature-service", desc: "Electronic signatures" },
  { prefix: "/marketplace", name: "marketplace-service", desc: "Marketplace and compliance apps" },
  { prefix: "/observation", name: "observation-deck-service", desc: "Supervisor dashboards" },
  { prefix: "/risk", name: "risk-service", desc: "Risk cases" },
  { prefix: "/dispute", name: "dispute-service", desc: "Disputes" },
  { prefix: "/policy", name: "policy-service", desc: "Policy as code" },
  { prefix: "/customs", name: "customs-service", desc: "Customs and trade" },
  { prefix: "/e-invoicing", name: "e-invoicing-service", desc: "E-invoicing" },
  { prefix: "/framework-register", name: "framework-register-service", desc: "Framework register" },
  { prefix: "/digital-id", name: "digital-id-service", desc: "Digital ID" },
  { prefix: "/consents", name: "consents-service", desc: "Consents" },
  { prefix: "/financial-intelligence", name: "financial-intelligence-service", desc: "Financial intelligence" },
  { prefix: "/regulatory-status", name: "regulatory-status-service", desc: "Regulatory status" },
];

export default function DevelopersPage() {
  return (
    <main style={{ padding: "2rem", maxWidth: 960, margin: "0 auto" }}>
      <h1>Buffr Sandbox developer portal</h1>
      <p>API reference and integration guide. All calls go through the gateway at the base URL. Auth uses a bearer session token or an API key.</p>
      <h2>Services</h2>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr>
            <th style={{ textAlign: "left", borderBottom: "1px solid #ccc", padding: "0.5rem" }}>Prefix</th>
            <th style={{ textAlign: "left", borderBottom: "1px solid #ccc", padding: "0.5rem" }}>Service</th>
            <th style={{ textAlign: "left", borderBottom: "1px solid #ccc", padding: "0.5rem" }}>Description</th>
          </tr>
        </thead>
        <tbody>
          {SERVICES.map((s) => (
            <tr key={s.prefix}>
              <td style={{ padding: "0.5rem", fontFamily: "monospace" }}>{s.prefix}</td>
              <td style={{ padding: "0.5rem" }}>{s.name}</td>
              <td style={{ padding: "0.5rem" }}>{s.desc}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2>Authentication and token lifecycle</h2>
      <p>Sign in with <code>POST /identity/sessions</code> using email and password. The response returns a bearer token and the session expiry. Privileged roles require MFA before the session is usable. Machine clients use <code>x-api-key</code>. Workspace apps use a short-lived workspace ticket.</p>
      <h2>Standard error responses</h2>
      <p>Errors return JSON in the form <code>&lbrace;&quot;error&quot;: &quot;snake_case_code&quot;, ...&rbrace;</code> with a meaningful HTTP status. Common statuses are 400, 401, 403, 404, 422 and 429.</p>
      <h2>Idempotency, pagination and rate limits</h2>
      <p>Send <code>Idempotency-Key</code> on POST requests that create records. List endpoints accept <code>limit</code> and <code>offset</code>. Registration and login endpoints are rate limited per source address.</p>
      <h2>API status and health</h2>
      <p>Each service exposes <code>/health</code>. Gateway health is available at the gateway base URL. Use these endpoints for service status checks.</p>
      <h2>Sandbox and mock integration environments</h2>
      <p>Use the gateway base URL for sandbox calls. Synthetic data and workspace reset endpoints support repeatable tests. Mock providers are available for open banking and payment rails.</p>
      <TryItConsole />
      <h2>Resources</h2>
      <ul>
        <li><Link href="/app">Console home</Link></li>
        <li>OpenAPI contracts: db/api/openapi/*.json</li>
        <li>API rules: docs/API.md</li>
      </ul>
    </main>
  );
}
