"use client";

import { failureMessage, LoadGate, type LoadState } from "../../../../components/domain";
import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../../lib/api";
import { copy } from "../../../../lib/copy";
import { Button, DataTable, ErrorBanner, PageHeader, Panel } from "../../../../components/ui";

type Consent = { id?: string; patient_ref?: string; scope_code?: string; status_code?: string; expires_at?: string };

export default function HealthConsentsPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<Consent[]>([]);
  const [state, setState] = useState<LoadState>("loading");

  const load = useCallback(async () => {
    setState("loading");
    setError(null);
    const r = await fetchApi("/health/consents");
    if (!r.ok) {
      setError(failureMessage(r));
      setItems([]);
      setState("failed");
      return;
    }
    const data = r.data as { consents?: Consent[] };
    setItems(Array.isArray(data?.consents) ? data.consents : []);
    setState("ready");
  }, [fetchApi]);

  useEffect(() => {
    void load();
  }, [load]);

  const revoke = async (id: string) => {
    await fetchApi(`/health/consents/${id}/revoke`, { method: "POST", body: JSON.stringify({ reason: "operator request" }) });
    void load();
  };

  return (
    <>
      <PageHeader title="Consent console (simulation)" description="Synthetic consent records. Canonical consent-service is source of truth; health caches." />
      {error && <ErrorBanner message={error} />}
      <LoadGate state={state} label={copy.workbench.states.loading}>
        <Panel title="Health consents">
          <DataTable
            caption="Synthetic consents"
            columns={["ID", "Patient", "Scope", "Status", "Expires", "Action"]}
            rows={items.map((c) => [
              c.id || "—",
              c.patient_ref || "—",
              c.scope_code || "—",
              c.status_code || "—",
              c.expires_at || "—",
              c.id && c.status_code !== "REVOKED" ? (
                <Button key="r" onClick={() => revoke(c.id!)}>Revoke</Button>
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
