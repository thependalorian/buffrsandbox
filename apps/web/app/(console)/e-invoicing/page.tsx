"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import { Callout, DataTable, ErrorBanner, KpiGrid, PageHeader, StatusBadge } from "../../../components/ui";
import { failureMessage, LoadGate, type LoadState } from "../../../components/domain";
import { LegalBasis } from "../../../components/LegalBasis";

type Row = Record<string, string | number | null>;

export default function EInvoicingPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [state, setState] = useState<LoadState>("loading");

  const load = useCallback(async () => {
    const r = await fetchApi("/e-invoicing/submissions");
    if (!r.ok) {
      setError(failureMessage(r));
      setRows([]);
      setState("failed");
      return;
    }
    setError(null);
    setRows((r.data as { submissions?: Row[] }).submissions ?? []);
    setState("ready");
  }, [fetchApi]);
  useEffect(() => { load(); }, [load]);

  const count = (s: string) => rows.filter((r) => r.status === s).length;
  return (
    <>
      <PageHeader title={copy.nav.eInvoicing} description={copy.revenue.eInvoicingDescription} />
      <Callout title="Simulation">{copy.revenue.simulation}</Callout>
      {error ? <ErrorBanner message={error} /> : null}
      <LoadGate state={state} label={copy.workbench.states.loading}>
      <KpiGrid items={[{ label: "Documents", value: rows.length }, { label: "Reported", value: count("REPORTED") }, { label: "Rejected", value: count("REJECTED") }]} />
      <DataTable caption="E-invoice submissions" columns={["Number", "Buyer", "Net", "Tax", "Total", "Currency", "Status"]} rows={rows.map((r) => [String(r.invoice_number ?? "-"), String(r.buyer_name ?? "-"), String(r.net_amount ?? "-"), String(r.vat_amount ?? "-"), String(r.total_amount ?? "-"), String(r.currency_code ?? "-"), <StatusBadge key="s" status={String(r.status ?? "UNKNOWN")} />])} />
      </LoadGate>
      <LegalBasis service="e-invoicing-service" />
    </>
  );
}
