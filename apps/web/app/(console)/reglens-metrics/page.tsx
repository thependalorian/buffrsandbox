"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import { DataTable, EmptyState, ErrorBanner, PageHeader } from "../../../components/ui";
import { failureMessage, LoadGate, type LoadState } from "../../../components/domain";

type Metric = { metric_code?: string; value?: string; recorded_at?: string };
type Audit = { id?: string; model_ref?: string; status?: string; recorded_at?: string };

export default function ReglensMetricsPage() {
  const { fetchApi } = useApi();
  const [metrics, setMetrics] = useState<Metric[]>([]);
  const [audits, setAudits] = useState<Audit[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<LoadState>("loading");

  const load = useCallback(async () => {
    const [m, a] = await Promise.all([fetchApi("/reglens/quality-metrics"), fetchApi("/reglens/bias-audit-results")]);
    const bad = [m, a].find((x) => !x.ok);
    if (bad) {
      setError(failureMessage(bad));
      setState("failed");
      return;
    }
    setMetrics((m.data as { metrics?: Metric[] }).metrics ?? []);
    setAudits((a.data as { results?: Audit[] }).results ?? []);
    setState("ready");
  }, [fetchApi]);

  useEffect(() => { load(); }, [load]);

  return (
    <>
      <PageHeader title="RegLens metrics" description="Quality metrics and bias audit results." />
      {error ? <ErrorBanner message={error} /> : null}
      <LoadGate state={state} label={copy.workbench.states.loading}>
        <DataTable caption="Quality metrics" columns={["Metric", "Value", "Recorded"]} rows={metrics.map((m) => [m.metric_code || "-", m.value || "-", m.recorded_at || "-"])} />
        {metrics.length === 0 ? <EmptyState title="No metrics" detail="No quality metrics are registered." /> : null}
        <DataTable caption="Bias audit results" columns={["Model", "Status", "Recorded"]} rows={audits.map((a) => [a.model_ref || "-", a.status || "-", a.recorded_at || "-"])} />
        {audits.length === 0 ? <EmptyState title="No audits" detail="No bias audit results are registered." /> : null}
      </LoadGate>
    </>
  );
}