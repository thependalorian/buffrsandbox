"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import { DataTable, EmptyState, ErrorBanner, PageHeader } from "../../../components/ui";
import { failureMessage, LoadGate, type LoadState } from "../../../components/domain";

type App = { id?: string; listing_id?: string; compliance_domain_code?: string; status?: string; created_at?: string };

export default function MarketplaceComplianceAppsPage() {
  const { fetchApi } = useApi();
  const [rows, setRows] = useState<App[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<LoadState>("loading");

  const load = useCallback(async () => {
    const r = await fetchApi("/marketplace/compliance-apps");
    if (!r.ok) {
      setError(failureMessage(r));
      setState("failed");
      return;
    }
    setRows((r.data as { compliance_apps?: App[] }).compliance_apps ?? []);
    setState("ready");
  }, [fetchApi]);

  useEffect(() => { load(); }, [load]);

  return (
    <>
      <PageHeader title="Marketplace compliance apps" description="Compliance apps listed in the marketplace." />
      {error ? <ErrorBanner message={error} /> : null}
      <LoadGate state={state} label={copy.workbench.states.loading}>
        <DataTable caption="Compliance apps" columns={["Listing", "Domain", "Status", "Created"]} rows={rows.map((r) => [r.listing_id || "-", r.compliance_domain_code || "-", r.status || "-", r.created_at || "-"])} />
        {rows.length === 0 ? <EmptyState title="No apps" detail="No compliance apps are registered." /> : null}
      </LoadGate>
    </>
  );
}