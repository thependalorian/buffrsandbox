"use client";

import { failureMessage, LoadGate, type LoadState } from "../../../../components/domain";
import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../../lib/api";
import { copy } from "../../../../lib/copy";
import { Button, CodeBlock, ErrorBanner, PageHeader, Panel } from "../../../../components/ui";

type Hs = { status?: string; service?: string };

export default function HealthOperationsPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [healthData, setHealthData] = useState<Hs | null>(null);
  const [providerData, setProviderData] = useState<Hs | null>(null);
  const [adapterHealth, setAdapterHealth] = useState<unknown>(null);
  const [state, setState] = useState<LoadState>("loading");

  const load = useCallback(async () => {
    setState("loading");
    setError(null);
    try {
      const [h, p, a] = await Promise.all([
        fetchApi("/health/health"),
        fetchApi("/health-providers/health"),
        fetchApi("/health/adapters/health"),
      ]);
      if (h.ok) setHealthData(h.data as Hs);
      else setError(failureMessage(h));
      if (p.ok) setProviderData(p.data as Hs);
      if (a.ok) setAdapterHealth(a.data);
      setState("ready");
    } catch {
      setError("Operations failed to load.");
      setState("failed");
    }
  }, [fetchApi]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <>
      <PageHeader
        title="Platform operations (simulation)"
        description="Health service health, adapters and scenario state. Invented data only."
        actions={
          <div className="page-header-actions">
            <Button variant="ghost" onClick={load}>
              Refresh
            </Button>
          </div>
        }
      />
      {error && <ErrorBanner message={error} />}
      <LoadGate state={state} label={copy.workbench.states.loading}>
        <Panel title="Service health">
          <p>Health data service: {healthData?.status || "—"}</p>
          <p>Provider service: {providerData?.status || "—"}</p>
        </Panel>
        <Panel title="Adapter health">
          <CodeBlock value={adapterHealth} />
        </Panel>
      </LoadGate>
    </>
  );
}