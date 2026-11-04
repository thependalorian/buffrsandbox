"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import { Callout, DataTable, ErrorBanner, KpiGrid, PageHeader, StatusBadge } from "../../../components/ui";
import { LegalBasis } from "../../../components/LegalBasis";

type Row = Record<string, string | number | null>;

export default function EInvoicingPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [rows, setRows] = useState<Row[]>([]);

  const load = useCallback(async () => {
    const r = await fetchApi("/e-invoicing/submissions");
    setError(r.ok ? null : r.error || copy.gatewayDown);
    setRows(r.ok ? (r.data as { submissions?: Row[] }).submissions ?? [] : []);
  }, [fetchApi]);
  useEffect(() => { load(); }, [load]);

  const count = (s: string) => rows.filter((r) => r.status === s).length;
  return (
    <>
      <PageHeader title={copy.nav.eInvoicing} description={copy.revenue.eInvoicingDescription} />
      <Callout title="Simulation">{copy.revenue.simulation}</Callout>
      {error ? <ErrorBanner message={error} /> : null}
      <KpiGrid items={[{ label: "Documents", value: rows.length }, { label: "Reported", value: count("REPORTED") }, { label: "Rejected", value: count("REJECTED") }]} />
      <DataTable columns={["Number", "Buyer", "Net", "Tax", "Total", "Currency", "Status"]} rows={rows.map((r) => [String(r.invoice_number ?? "-"), String(r.buyer_name ?? "-"), String(r.net_amount ?? "-"), String(r.vat_amount ?? "-"), String(r.total_amount ?? "-"), String(r.currency_code ?? "-"), <StatusBadge key="s" status={String(r.status ?? "UNKNOWN")} />])} />
      <LegalBasis service="e-invoicing-service" />
    </>
  );
}
