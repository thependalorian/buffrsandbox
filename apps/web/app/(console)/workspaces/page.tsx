"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useApi } from "../../../lib/api";
import { toProvisionBody } from "../../../lib/sandbox-api";
import { copy } from "../../../lib/copy";
import { useInnovatorProfileMissing } from "../../../lib/use-innovator-profile-gate";
import {
  Button,
  Callout,
  ErrorBanner,
  KpiGrid,
  EmptyState,
  PageHeader,
  Panel,
  ReasonModal,
  StatusChangeModal,
} from "../../../components/ui";
import { WorkspaceStatusCard } from "../../../components/domain";

type Workspace = {
  id?: string;
  status?: string;
  lifecycle_state?: string;
  dataset_bundle?: string;
  endpoint_url?: string | null;
  container_id?: string | null;
  idle_timeout_minutes?: number;
  last_active_at?: string;
  application_id?: string | null;
  air_gapped?: boolean;
  egress_policy_code?: string;
};

export default function WorkspacesPage() {
  return (
    <Suspense fallback={null}>
      <WorkspacesPageInner />
    </Suspense>
  );
}

function WorkspacesPageInner() {
  const { fetchApi } = useApi();
  const router = useRouter();
  const searchParams = useSearchParams();
  const applicationId = searchParams.get("application_id");
  const sandboxId = searchParams.get("sandbox_id");
  const workloadType = searchParams.get("workload_type") || "workspace";
  const profileId = searchParams.get("profile_id") || undefined;
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [pendingDestroy, setPendingDestroy] = useState<string | null>(null);
  const [pendingChange, setPendingChange] = useState<{ id: string; status: string } | null>(null);
  const profileMissing = useInnovatorProfileMissing();

  const load = useCallback(async () => {
    const r = await fetchApi(
      applicationId ? `/workspaces?application_id=${applicationId}` : "/workspaces",
    );
    if (!r.ok) {
      setError(r.error || copy.gatewayDown);
      setWorkspaces([]);
      return;
    }
    setError(null);
    const data = r.data as { workspaces?: Workspace[] };
    setWorkspaces(Array.isArray(data.workspaces) ? data.workspaces : []);
  }, [fetchApi, applicationId]);

  useEffect(() => {
    load();
  }, [load]);

  async function provision() {
    // Idempotency key (work order DEC-35/W19 section 10.3): a client-generated
    // value so a double click or a retry returns the same workspace.
    const idempotencyKey = `ws-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    const req = {
      sandboxId: sandboxId || "default",
      workloadType: workloadType as "workspace" | "notebook",
      profileId: profileId || "default",
      idempotencyKey,
    };
    const body = toProvisionBody(req, { applicationId });
    const r = await fetchApi("/workspaces", {
      method: "POST",
      body: JSON.stringify(body),
    });
    if (!r.ok) {
      setError(r.error || copy.gatewayDown);
      return;
    }
    const newId = String((r.data as { id?: string }).id || "");
    setNote(`Provisioned ${newId} (${String((r.data as { status?: string }).status || "")})`);
    // Poll until a terminal state so the UI reflects authoritative status.
    if (newId) {
      let attempts = 0;
      while (attempts < 30) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
        const sr = await fetchApi(`/workspaces/${newId}`);
        if (!sr.ok) break;
        const s = String((sr.data as { status?: string }).status || "");
        if (s === "READY" || s === "SUSPENDED" || s === "ABANDONED" || s === "DESTROYED") break;
        attempts++;
      }
    }
    load();
  }

  async function transition(id: string, status: string, reason: string) {
    const r = await fetchApi(`/workspaces/${id}/transition`, {
      method: "POST",
      body: JSON.stringify({ status, reason }),
    });
    if (!r.ok) {
      setError(r.error || "Transition failed");
      return;
    }
    setNote(`${id} → ${status}`);
    load();
  }

  async function confirmDestroy(reason: string) {
    if (!pendingDestroy) return;
    const id = pendingDestroy;
    setPendingDestroy(null);
    await transition(id, "DESTROYED", reason);
  }

  return (
    <>
      <PageHeader
        title="Workspaces"
        description={
          applicationId
            ? `Filtered to application ${applicationId}. Provisioning here attaches the new workspace to that application.`
            : "Provision an isolated sandbox environment, mark it ready, suspend it, or destroy it. Destroying a workspace clears its endpoint and cannot be undone."
        }
        actions={
          <>
            {applicationId ? (
              <Button variant="ghost" onClick={() => router.push("/workspaces")}>
                Clear filter
              </Button>
            ) : null}
            <Button variant="ghost" onClick={load}>
              Refresh
            </Button>
          </>
        }
      />
      {error ? <ErrorBanner message={error} /> : null}
      {note ? <p className="muted">{note}</p> : null}

      {profileMissing ? (
        <Callout title={copy.primitives.workspace.profileMissingTitle} tone="warn">
          <p style={{ marginTop: 0 }}>{copy.primitives.workspace.profileMissingDetail}</p>
          <Button variant="ghost" onClick={() => router.push("/innovator-profile")}>
            {copy.primitives.workspace.profileMissingAction}
          </Button>
        </Callout>
      ) : null}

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

      <Panel title="Provision" description="Starts a new isolated environment for this organisation.">
        <Button onClick={provision}>Provision workspace</Button>
      </Panel>

      <Panel title="Org workspaces">
        {workspaces.length === 0 ? (
          <EmptyState title="No workspaces" detail="Provision a workspace and it appears here." />
        ) : (
          <div className="resource-card-grid">
            {workspaces.map((w) => (
              <WorkspaceStatusCard
                key={w.id || ""}
                workspace={w}
                actions={
                  w.id ? (
                    <>
                      <Button variant="ghost" onClick={() => router.push(`/workspaces/${w.id}`)}>
                        {copy.primitives.workspace.openWorkspace}
                      </Button>
                      <Button variant="ghost" onClick={() => setPendingChange({ id: String(w.id), status: "READY" })}>
                        Ready
                      </Button>
                      <Button variant="ghost" onClick={() => setPendingChange({ id: String(w.id), status: "SUSPENDED" })}>
                        Suspend
                      </Button>
                      <Button variant="danger" onClick={() => setPendingDestroy(String(w.id))}>
                        Destroy
                      </Button>
                    </>
                  ) : null
                }
              />
            ))}
          </div>
        )}
      </Panel>

      <ReasonModal
        open={pendingDestroy !== null}
        title="Destroy workspace"
        confirmLabel="Destroy workspace"
        onClose={() => setPendingDestroy(null)}
        onConfirm={confirmDestroy}
      >
        <p>
          This permanently clears the workspace endpoint and cannot be undone. Destroy{" "}
          <strong>{pendingDestroy}</strong>?
        </p>
      </ReasonModal>
      <StatusChangeModal pending={pendingChange} setPending={setPendingChange} onConfirm={transition} />
    </>
  );
}
