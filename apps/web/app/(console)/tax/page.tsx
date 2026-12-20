"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import { Callout, DataTable, ErrorBanner, KpiGrid, PageHeader, StatusBadge } from "../../../components/ui";
import { failureMessage, LoadGate, type LoadState } from "../../../components/domain";
import { LegalBasis } from "../../../components/LegalBasis";

type Row = Record<string, string | number | boolean | null>;
type Kpis = { on_time_filing_rate_percent?: number | null; on_time_payment_rate_percent?: number | null; registered_taxpayers?: number; electronic_filers?: number; published_targets?: Array<{ code: string; label: string; value?: string | number }> };

export default function TaxPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [taxpayers, setTaxpayers] = useState<Row[]>([]);
  const [returns, setReturns] = useState<Row[]>([]);
  const [assessments, setAssessments] = useState<Row[]>([]);
  const [kpis, setKpis] = useState<Kpis>({});
  const [state, setState] = useState<LoadState>("loading");

  const load = useCallback(async () => {
    const [t, r, a, k] = await Promise.all([fetchApi("/tax/taxpayers"), fetchApi("/tax/returns"), fetchApi("/tax/assessments"), fetchApi("/tax/kpis")]);
    const bad = [t, r, a, k].find((x) => !x.ok);
    if (bad) {
      setError(failureMessage(bad));
      setState("failed");
      return;
    }
    setError(null);
    setTaxpayers((t.data as { taxpayers?: Row[] }).taxpayers ?? []);
    setReturns((r.data as { returns?: Row[] }).returns ?? []);
    setAssessments((a.data as { assessments?: Row[] }).assessments ?? []);
    setKpis(k.data as Kpis);
    setState("ready");
  }, [fetchApi]);
  useEffect(() => { load(); }, [load]);

  const pct = (v?: number | null) => (v === null || v === undefined ? copy.workbench.states.unavailableShort : `${v}%`);
  return (
    <>
      <PageHeader title={copy.nav.tax} description={copy.revenue.taxDescription} />
      <Callout title="Simulation">{copy.revenue.simulation}</Callout>
      {error ? <ErrorBanner message={error} /> : null}
      <LoadGate state={state} label={copy.workbench.states.loading}>
      <KpiGrid items={[
        { label: "Registered taxpayers", value: kpis.registered_taxpayers ?? copy.workbench.states.unavailableShort },
        { label: "Electronic filers", value: kpis.electronic_filers ?? copy.workbench.states.unavailableShort },
        { label: "On-time filing", value: pct(kpis.on_time_filing_rate_percent) },
        { label: "On-time payment", value: pct(kpis.on_time_payment_rate_percent) },
      ]} />
      <DataTable caption="Taxpayers" columns={["Taxpayer", "Name", "Type", "Electronic filer", "Status"]} rows={taxpayers.map((t) => [String(t.taxpayer_ref ?? "-"), String(t.legal_name ?? "-"), String(t.taxpayer_type_code ?? "-"), t.electronic_filer ? "Yes" : "No", <StatusBadge key="s" status={String(t.status ?? "UNKNOWN")} />])} />
      <DataTable caption="Returns" columns={["Return", "Period end", "Due", "Tax", "Net", "Status"]} rows={returns.map((r) => [String(r.id ?? "-").slice(0, 8), String(r.period_end ?? "-"), String(r.due_date ?? "-"), String(r.tax_amount ?? "-"), String(r.net_amount ?? "-"), <StatusBadge key="s" status={String(r.status ?? "UNKNOWN")} />])} />
      <DataTable caption="Assessments" columns={["Assessment", "Capital", "Penalty", "Interest", "Total", "Paid", "Status"]} rows={assessments.map((a) => [String(a.id ?? "-").slice(0, 8), String(a.capital_amount ?? "-"), String(a.penalty_amount ?? "-"), String(a.interest_amount ?? "-"), String(a.total_amount ?? "-"), String(a.paid_amount ?? "-"), <StatusBadge key="s" status={String(a.status ?? "UNKNOWN")} />])} />
      {kpis.published_targets?.length ? <DataTable caption="Published plan targets" columns={["Plan target", "Value"]} rows={kpis.published_targets.map((p) => [p.label, String(p.value ?? "-")])} /> : null}
      </LoadGate>
      <LegalBasis service="tax-administration-service" />
    </>
  );
}
