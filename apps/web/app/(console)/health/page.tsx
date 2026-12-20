"use client";

import { failureMessage, LoadGate, type LoadState } from "../../../components/domain";
import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import {
  Button,
  DataTable,
  ErrorBanner,
  KpiGrid,
  PageHeader,
  Panel,
  StatusBadge,
} from "../../../components/ui";

type HealthStatus = { status?: string; service?: string; port?: number; simulation?: boolean };

export default function HealthOverviewPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [healthData, setHealthData] = useState<HealthStatus | null>(null);
  const [providerData, setProviderData] = useState<HealthStatus | null>(null);
  const [patients, setPatients] = useState<number>(0);
  const [providers, setProviders] = useState<number>(0);
  const [state, setState] = useState<LoadState>("loading");

  const load = useCallback(async () => {
    setState("loading");
    setError(null);
    try {
      const [h, p, pts, prvs] = await Promise.all([
        fetchApi("/health/health"),
        fetchApi("/health-providers/health"),
        fetchApi("/health/patients"),
        fetchApi("/health-providers/providers"),
      ]);
      if (h.ok) setHealthData(h.data as HealthStatus);
      if (p.ok) setProviderData(p.data as HealthStatus);
      const pData = pts.data as { patients?: unknown[] } | null;
      setPatients(Array.isArray(pData?.patients) ? pData!.patients.length : 0);
      const prData = prvs.data as { providers?: unknown[] } | null;
      setProviders(Array.isArray(prData?.providers) ? prData!.providers.length : 0);
      setState("ready");
    } catch {
      setError("Health services failed to load.");
      setState("failed");
    }
  }, [fetchApi]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      <PageHeader
        title="Health data (simulation)"
        description="Synthetic health data infrastructure. Every record is invented test data. No live health system, no real patient data, no MoHSS connection."
        actions={
          <div className="page-header-actions">
            <Button variant="ghost" onClick={load}>
              Refresh
            </Button>
          </div>
        }
      />
      {error ? <ErrorBanner message={error} /> : null}
      <LoadGate state={state} label={copy.workbench.states.loading}>
        <KpiGrid
          items={[
            { label: "Synthetic patients", value: patients },
            { label: "Synthetic providers", value: providers },
            { label: "Health data service", value: healthData?.status || "—" },
            { label: "Provider service", value: providerData?.status || "—" },
          ]}
        />
      </LoadGate>
      <Panel title="Simulation boundary" description="This vertical is a simulator only.">
        <p>
          All patients, providers, records and codes are synthetic. No real patient data is stored or processed.
          FHIR R4 is the interoperability target. ICD-10/ICD-11 and LOINC are the initial terminology sets.
          SNOMED CT remains unavailable until licensing decisions are settled.
        </p>
      </Panel>
      <Panel title="Quick links" description="Open a health workspace">
        <DataTable
          caption="Health workspaces"
          columns={["Workspace", "Path"]}
          rows={[
            ["Patient index", "/health/patients"],
            ["Synthetic patient record", "/health/patients/P-9001"],
            ["Provider directory", "/health/providers"],
            ["Provider operations", "/health/provider-ops"],
            ["MPI match review", "/health/match-review"],
            ["Consent console", "/health/consents"],
            ["Break-glass console", "/health/break-glass"],
            ["Clinician workbench", "/health/clinician"],
            ["Patient/representative access", "/health/patient-access"],
            ["Diagnostics", "/health/diagnostics"],
            ["Pharmacy and medication", "/health/pharmacy"],
            ["Appointments/referrals/telehealth", "/health/appointments"],
            ["Medical aid and claims", "/health/claims"],
            ["Insurance simulation", "/health/insurance"],
            ["Impairment assessment", "/health/impairment"],
            ["Investment and retirement", "/health/investment"],
            ["Group assurance", "/health/group-assurance"],
            ["Severe illness conditions", "/health/severe-illness"],
            ["Claim fraud detection", "/health/claim-fraud"],
            ["FHIR explorer", "/health/fhir"],
            ["Terminology browser", "/health/terminology"],
            ["Research governance", "/health/research"],
            ["Analytics", "/health/analytics"],
            ["Platform operations", "/health/operations"],
            ["Developer portal", "/health/developer-portal"],
          ]}
        />
      </Panel>
    </>
  );
}