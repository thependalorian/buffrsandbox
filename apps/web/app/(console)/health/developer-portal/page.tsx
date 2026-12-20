"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../../lib/api";
import { copy } from "../../../../lib/copy";
import { Button, DataTable, ErrorBanner, Field, KpiGrid, PageHeader, Panel } from "../../../../components/ui";

type Endpoint = { method: string; path: string; description: string };

const ENDPOINTS: Endpoint[] = [
  { method: "GET", path: "/health/health", description: "Health data service status" },
  { method: "GET", path: "/health/patients", description: "List synthetic patients" },
  { method: "GET", path: "/health/patients/:ref", description: "Get patient by ref" },
  { method: "GET", path: "/health/patients/:ref/summary", description: "Patient summary counts" },
  { method: "GET", path: "/health/patients/:ref/observations", description: "List observations" },
  { method: "POST", path: "/health/patients/:ref/observations", description: "Create observation" },
  { method: "GET", path: "/health/patients/:ref/conditions", description: "List conditions" },
  { method: "POST", path: "/health/patients/:ref/conditions", description: "Create condition" },
  { method: "GET", path: "/health/patients/:ref/medications", description: "List medications" },
  { method: "POST", path: "/health/patients/:ref/medications", description: "Create medication" },
  { method: "GET", path: "/health/patients/:ref/allergies", description: "List allergies" },
  { method: "POST", path: "/health/patients/:ref/allergies", description: "Create allergy" },
  { method: "GET", path: "/health/patients/:ref/encounters", description: "List encounters" },
  { method: "POST", path: "/health/patients/:ref/encounters", description: "Create encounter" },
  { method: "POST", path: "/health/access-check", description: "Access check" },
  { method: "POST", path: "/health/consents", description: "Create consent" },
  { method: "GET", path: "/health/consents", description: "List consents" },
  { method: "POST", path: "/health/consents/:id/revoke", description: "Revoke consent" },
  { method: "POST", path: "/health/break-glass", description: "Break-glass access" },
  { method: "POST", path: "/health/fhir/transform", description: "FHIR transform" },
  { method: "GET", path: "/health/fhir/metadata", description: "FHIR CapabilityStatement" },
  { method: "POST", path: "/health/fhir/resources", description: "Create FHIR resource" },
  { method: "GET", path: "/health/fhir/resources", description: "Search FHIR resources" },
  { method: "GET", path: "/health/fhir/resources/:id", description: "Read FHIR resource" },
  { method: "POST", path: "/health/fhir/resources/:id/version", description: "Version FHIR resource" },
  { method: "POST", path: "/health/fhir/validate", description: "Validate FHIR resource" },
  { method: "POST", path: "/health/fhir/bundle", description: "Create FHIR Bundle" },
  { method: "GET", path: "/health/fhir/profiles", description: "List FHIR profiles" },
  { method: "GET", path: "/health/terminology/code-systems", description: "List code systems" },
  { method: "GET", path: "/health/terminology/concepts", description: "List concepts" },
  { method: "POST", path: "/health/terminology/value-sets", description: "Create value set" },
  { method: "GET", path: "/health/terminology/value-sets", description: "List value sets" },
  { method: "POST", path: "/health/terminology/value-sets/:id/expand", description: "Expand value set" },
  { method: "POST", path: "/health/terminology/concept-maps", description: "Create concept map" },
  { method: "POST", path: "/health/terminology/concept-maps/:id/entries", description: "Add concept map entry" },
  { method: "GET", path: "/health/terminology/concept-maps", description: "List concept maps" },
  { method: "GET", path: "/health-providers/health", description: "Provider service status" },
  { method: "GET", path: "/health-providers/providers", description: "List providers" },
  { method: "GET", path: "/health-providers/facilities", description: "List facilities" },
  { method: "GET", path: "/health-providers/practitioners", description: "List practitioners" },
];

export default function HealthDeveloperPortalPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [requestPath, setRequestPath] = useState("/health/health");
  const [requestMethod, setRequestMethod] = useState("GET");
  const [requestBody, setRequestBody] = useState("");
  const [response, setResponse] = useState<string | null>(null);
  const [state, setState] = useState<"ready">("ready");

  const sendRequest = useCallback(async () => {
    setError(null);
    setResponse(null);
    try {
      const opts: RequestInit = { method: requestMethod };
      if (requestMethod !== "GET" && requestBody.trim()) {
        opts.body = requestBody;
        opts.headers = { "content-type": "application/json" };
      }
      const r = await fetchApi(requestPath, opts);
      setResponse(JSON.stringify(r.data ?? r, null, 2));
    } catch (e) {
      setError(String(e));
    }
  }, [fetchApi, requestPath, requestMethod, requestBody]);

  const codeSample = `// JavaScript (fetch)\nconst res = await fetch("${requestPath}", {\n  method: "${requestMethod}",\n  headers: { "content-type": "application/json" },\n  ${requestMethod !== "GET" ? `body: JSON.stringify(${requestBody || "{}"}),` : ""}\n});\nconst data = await res.json();\nconsole.log(data);\n\n// curl\ncurl -X ${requestMethod} http://localhost:3000${requestPath} ${requestMethod !== "GET" ? `-H "content-type: application/json" -d '${requestBody || "{}"}'` : ""}`;

  return (
    <>
      <PageHeader
        title="Developer portal (simulation)"
        description="Explore health data and provider APIs. Synthetic data only. All endpoints are simulation."
      />
      {error && <ErrorBanner message={error} />}
      <Panel title="API keys" description="Synthetic keys for sandbox use only.">
        <DataTable
          caption="API keys"
          columns={["Key name", "Value", "Scope"]}
          rows={[
            ["SANDBOX_SERVICE_TOKEN", "synthetic-token-***", "All health endpoints"],
            ["X-MEMBER-ROLE", "CLINICIAN / INNOVATOR_USER", "Role-based access"],
          ]}
        />
      </Panel>
      <Panel title="Rate limits" description="Simulation rate limits.">
        <DataTable
          caption="Rate limits"
          columns={["Tier", "Requests/min", "Burst"]}
          rows={[
            ["Standard", "60", "10"],
            ["Premium", "300", "50"],
            ["Research", "1000", "100"],
          ]}
        />
      </Panel>
      <Panel title="Request builder" description="Build and send a request.">
        <div className="form-row cols-2">
          <Field id="method" label="Method">
            <select id="method" value={requestMethod} onChange={(e) => setRequestMethod(e.target.value)}>
              {["GET", "POST"].map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </Field>
          <Field id="path" label="Path">
            <select id="path" value={requestPath} onChange={(e) => setRequestPath(e.target.value)}>
              {ENDPOINTS.map((e) => (
                <option key={e.path} value={e.path}>{e.method} {e.path}</option>
              ))}
            </select>
          </Field>
        </div>
        {requestMethod !== "GET" && (
          <Field id="body" label="Request body (JSON)">
            <textarea id="body" value={requestBody} onChange={(e) => setRequestBody(e.target.value)} rows={6} placeholder='{"patient_ref": "P-9001"}' />
          </Field>
        )}
        <Button onClick={sendRequest}>Send request</Button>
        {response && (
          <Panel title="Response">
            <pre style={{ whiteSpace: "pre-wrap", fontSize: "0.85rem", maxHeight: 400, overflow: "auto" }}>{response}</pre>
          </Panel>
        )}
      </Panel>
      <Panel title="Code samples" description="Generated from the request above.">
        <pre style={{ whiteSpace: "pre-wrap", fontSize: "0.85rem" }}>{codeSample}</pre>
      </Panel>
      <Panel title="Endpoint catalogue" description="All available health endpoints.">
        <DataTable
          caption="Endpoints"
          columns={["Method", "Path", "Description"]}
          rows={ENDPOINTS.map((e) => [e.method, e.path, e.description])}
        />
      </Panel>
    </>
  );
}
