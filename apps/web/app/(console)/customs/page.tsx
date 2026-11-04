"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import { Callout, DataTable, ErrorBanner, KpiGrid, PageHeader, StatusBadge } from "../../../components/ui";
import { LegalBasis } from "../../../components/LegalBasis";

type Row = Record<string, string | number | null>;

export default function CustomsPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [declarations, setDeclarations] = useState<Row[]>([]);
  const [posts, setPosts] = useState<Row[]>([]);
  const [reference, setReference] = useState<number | null>(null);

  const load = useCallback(async () => {
    const [d, t] = await Promise.all([fetchApi("/customs/declarations"), fetchApi("/customs/time-release")]);
    setError(d.ok ? null : d.error || copy.gatewayDown);
    setDeclarations(d.ok ? (d.data as { declarations?: Row[] }).declarations ?? [] : []);
    const td = t.ok ? (t.data as { border_posts?: Row[]; posts?: Row[]; port_of_walvis_bay_reference_minutes?: number }) : {};
    setPosts(td.border_posts ?? td.posts ?? []);
    setReference(td.port_of_walvis_bay_reference_minutes ?? null);
  }, [fetchApi]);
  useEffect(() => { load(); }, [load]);

  return (
    <>
      <PageHeader title={copy.nav.customs} description={copy.revenue.customsDescription} />
      <Callout title="Simulation">{copy.revenue.simulation}</Callout>
      {error ? <ErrorBanner message={error} /> : null}
      <KpiGrid items={[
        { label: "Declarations", value: declarations.length },
        { label: "Border posts with releases", value: posts.length },
        { label: "Walvis Bay reference (minutes)", value: reference ?? "-" },
      ]} />
      <DataTable columns={["Reference", "Regime", "Border post", "Declared value", "Currency", "Status"]} rows={declarations.map((d) => [String(d.unique_consignment_ref ?? "-"), String(d.regime_code ?? "-"), String(d.border_post_code ?? "-"), String(d.declared_value_amount ?? "-"), String(d.currency_code ?? "-"), <StatusBadge key="s" status={String(d.status ?? "UNKNOWN")} />])} />
      <DataTable columns={["Border post", "Released", "Average minutes"]} rows={posts.map((p) => [String(p.border_post_code ?? "-"), String(p.released ?? "-"), String(p.average_minutes ?? "-")])} />
      <LegalBasis service="customs-service" />
    </>
  );
}
