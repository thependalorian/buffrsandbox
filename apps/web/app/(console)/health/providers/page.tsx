"use client";

import { failureMessage, LoadGate, type LoadState } from "../../../../components/domain";
import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../../lib/api";
import { copy } from "../../../../lib/copy";
import {
  Button,
  DataTable,
  ErrorBanner,
  KpiGrid,
  PageHeader,
  Panel,
  StatusBadge,
} from "../../../../components/ui";

type Provider = {
  id?: string;
  provider_ref?: string;
  name?: string;
  provider_type_code?: string;
  status?: string;
};

export default function HealthProvidersPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<Provider[]>([]);
  const [state, setState] = useState<LoadState>("loading");

  const load = useCallback(async () => {
    setState("loading");
    setError(null);
    const r = await fetchApi("/health-providers/providers");
    if (!r.ok) {
      setError(failureMessage(r));
      setItems([]);
      setState("failed");
      return;
    }
    const data = r.data as { providers?: Provider[] };
    setItems(Array.isArray(data?.providers) ? data.providers : []);
    setState("ready");
  }, [fetchApi]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      <PageHeader
        title="Synthetic provider directory"
        description="Invented providers, facilities and practitioners. No real organisation."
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
        <KpiGrid items={[{ label: "Synthetic providers", value: items.length }]} />
      </LoadGate>
      <LoadGate state={state} label={copy.workbench.states.loading}>
        <DataTable
          caption="Synthetic providers"
          columns={["Ref", "Name", "Type", "Status"]}
          rows={items.map((p) => [
            p.provider_ref || "—",
            p.name || "—",
            p.provider_type_code || "—",
            <StatusBadge key="s" status={p.status || "UNKNOWN"} />,
          ])}
        />
      </LoadGate>
    </>
  );
}