"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import { DataTable, EmptyState, ErrorBanner, PageHeader } from "../../../components/ui";
import { failureMessage, LoadGate, type LoadState } from "../../../components/domain";

type Row = Record<string, string | number | boolean | null>;

export default function SupervisorDashboardPage() {
  const { fetchApi } = useApi();
  const [market, setMarket] = useState<Row[]>([]);
  const [risk, setRisk] = useState<Row[]>([]);
  const [operational, setOperational] = useState<Row[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<LoadState>("loading");

  const load = useCallback(async () => {
    const [m, r, o] = await Promise.all([
      fetchApi("/deck/market-activity"),
      fetchApi("/deck/risk-assessment"),
      fetchApi("/deck/operational-activity"),
    ]);
    const bad = [m, r, o].find((x) => !x.ok);
    if (bad) {
      setError(failureMessage(bad));
      setState("failed");
      return;
    }
    setMarket((m.data as { items?: Row[] }).items ?? []);
    setRisk((r.data as { items?: Row[] }).items ?? []);
    setOperational((o.data as { items?: Row[] }).items ?? []);
    setState("ready");
  }, [fetchApi]);

  useEffect(() => { load(); }, [load]);

  return (
    <>
      <PageHeader title="Supervisor dashboard" description="Market activity, risk assessment, and operational activity." />
      {error ? <ErrorBanner message={error} /> : null}
      <LoadGate state={state} label={copy.workbench.states.loading}>
        <DataTable caption="Market activity" columns={["Item", "Value"]} rows={market.map((x) => [String(x.label ?? x.name ?? "-"), String(x.value ?? "-")])} />
        <DataTable caption="Risk assessment" columns={["Item", "Value"]} rows={risk.map((x) => [String(x.label ?? x.name ?? "-"), String(x.value ?? "-")])} />
        <DataTable caption="Operational activity" columns={["Item", "Value"]} rows={operational.map((x) => [String(x.label ?? x.name ?? "-"), String(x.value ?? "-")])} />
        {market.length === 0 && risk.length === 0 && operational.length === 0 ? <EmptyState title="No data" detail="No supervisor data is available." /> : null}
      </LoadGate>
    </>
  );
}