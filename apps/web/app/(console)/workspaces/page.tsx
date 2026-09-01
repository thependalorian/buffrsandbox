"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import {
  Button,
  DataTable,
  EmptyState,
  ErrorBanner,
  KpiGrid,
  PageHeader,
  Panel,
  StatusBadge,
} from "../../../components/ui";

type Workspace = {
  id?: string;
  status?: string;
  dataset_bundle?: string;
  endpoint_url?: string | null;
};

export default function WorkspacesPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);

  const load = useCallback(async () => {
    const r = await fetchApi("/workspaces");
    if (!r.ok) {
      setError(r.error || copy.gatewayDown);
      setWorkspaces([]);
      return;
    }
    setError(null);
    const data = r.data as { workspaces?: Workspace[] };
    setWorkspaces(Array.isArray(data.workspaces) ? data.workspaces : []);
  }, [fetchApi]);

  useEffect(() => {
    load();
  }, [load]);

  async function provision() {
    const r = await fetchApi("/workspaces", {
      method: "POST",
      body: JSON.stringify({ dataset_bundle: "customers-10k" }),
    });
    if (!r.ok) {
      setError(r.error || copy.gatewayDown);
      return;
    }
    setNote(`Provisioned ${String((r.data as { id?: string }).id || "")}`);
    load();
  }

  async function transition(id: string, status: string) {
    const r = await fetchApi(`/workspaces/${id}/transition`, {
      method: "POST",
      body: JSON.stringify({ status, reason: "demo UI" }),
    });
    if (!r.ok) {
      setError(r.error || "Transition failed");
      return;
    }
    setNote(`${id} → ${status}`);
    load();
  }

  return (
    <>
      <PageHeader
        title="Workspaces"
        description="workspaces table: provision, READY, SUSPEND, DESTROY. endpoint_url clears on destroy."
        actions={
          <Button variant="ghost" onClick={load}>
            Refresh
          </Button>
        }
      />
      {error ? <ErrorBanner message={error} /> : null}
      {note ? <p className="muted">{note}</p> : null}

      <KpiGrid
        items={[
          {
            label: "Workspaces",
            value: workspaces.length,
            hint: "Active org rows",
          },
          {
            label: "Ready",
            value: workspaces.filter((w) => w.status === "READY").length,
            hint: "Usable endpoints",
          },
        ]}
      />

      <Panel title="Provision" description="Creates PROVISIONING row">
        <Button onClick={provision}>Provision workspace</Button>
      </Panel>

      <Panel title="Org workspaces">
        {workspaces.length === 0 ? (
          <EmptyState
            title="No workspaces"
            detail="Provision to call workspace-service."
          />
        ) : (
          <DataTable
            columns={["ID", "Dataset", "Status", "Endpoint", "Ops"]}
            rows={workspaces.map((w) => [
              w.id || "—",
              w.dataset_bundle || "—",
              <StatusBadge key={w.id} status={w.status || "UNKNOWN"} />,
              w.endpoint_url || "—",
              w.id ? (
                <div key={`ops-${w.id}`} className="page-header-actions">
                  <Button
                    variant="ghost"
                    onClick={() => transition(String(w.id), "READY")}
                  >
                    Ready
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => transition(String(w.id), "SUSPENDED")}
                  >
                    Suspend
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => transition(String(w.id), "DESTROYED")}
                  >
                    Destroy
                  </Button>
                </div>
              ) : (
                "—"
              ),
            ])}
          />
        )}
      </Panel>
    </>
  );
}
