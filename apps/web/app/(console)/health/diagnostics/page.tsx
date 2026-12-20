"use client";

import { LoadGate, type LoadState } from "../../../../components/domain";
import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../../lib/api";
import {
  Button,
  DataTable,
  ErrorBanner,
  PageHeader,
  Panel,
} from "../../../../components/ui";

type DiagnosticResult = {
  id?: string;
  result_code?: string;
  value_text?: string;
  unit?: string;
  status_code?: string;
};

type CriticalResult = {
  id?: string;
  severity?: string;
  status_code?: string;
  reason?: string;
};

export default function HealthDiagnosticsPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<DiagnosticResult[]>([]);
  const [critical, setCritical] = useState<CriticalResult[]>([]);
  const [state, setState] = useState<LoadState>("loading");

  const load = useCallback(async () => {
    setState("loading");
    setError(null);
    try {
      const [r, c] = await Promise.all([
        fetchApi("/health/diagnostic-results"),
        fetchApi("/health/critical-results"),
      ]);
      const rd = r.data as { results?: DiagnosticResult[] } | null;
      setResults(Array.isArray(rd?.results) ? rd!.results : []);
      const cd = c.data as { critical_results?: CriticalResult[] } | null;
      setCritical(Array.isArray(cd?.critical_results) ? cd!.critical_results : []);
      setState("ready");
    } catch {
      setError("Diagnostics failed to load.");
      setState("failed");
    }
  }, [fetchApi]);

  useEffect(() => {
    load();
  }, [load]);

  const acknowledge = async (id: string) => {
    await fetchApi(`/health/critical-results/${id}/acknowledge`, { method: "POST", body: JSON.stringify({}) });
    load();
  };

  return (
    <>
      <PageHeader
        title="Diagnostics (simulation)"
        description="Synthetic diagnostic results and critical results. Invented test data only."
      />
      {error && <ErrorBanner message={error} />}
      <LoadGate state={state} label="Loading diagnostics...">
        <Panel title="Diagnostic results">
          <DataTable
            caption="Synthetic diagnostic results"
            columns={["Code", "Value", "Unit", "Status"]}
            rows={results.map((r) => [
              r.result_code || "—",
              r.value_text || "—",
              r.unit || "—",
              r.status_code || "—",
            ])}
          />
        </Panel>
        <Panel title="Critical results">
          <DataTable
            caption="Synthetic critical results"
            columns={["Severity", "Status", "Reason", "Action"]}
            rows={critical.map((c) => [
              c.severity || "—",
              c.status_code || "—",
              c.reason || "—",
              c.id ? (
                <Button onClick={() => acknowledge(c.id!)}>
                  Acknowledge
                </Button>
              ) : (
                "—"
              ),
            ])}
          />
        </Panel>
      </LoadGate>
    </>
  );
}