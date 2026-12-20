"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import { Button, DataTable, EmptyState, ErrorBanner, PageHeader, Panel, Skeleton, StatusBadge } from "../../../components/ui";

type Grant = { id: string; reason: string; status: string; expires_at?: string | null; created_at: string };

// The tenant side of break-glass access. The platform operator asks, and an owner or admin of
// this organisation decides. The server checks membership and role. Nothing opens without approval.
export default function AccessRequestsPage() {
  const { fetchApi } = useApi();
  const t = copy.consoleStates.accessRequests;
  const [error, setError] = useState<string | null>(null);
  const [grants, setGrants] = useState<Grant[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");

  const load = useCallback(async () => {
    const r = await fetchApi("/identity/break-glass");
    if (!r.ok) {
      setState("failed");
      return;
    }
    const d = (r.data || {}) as { grants?: Grant[] };
    setGrants(Array.isArray(d.grants) ? d.grants : []);
    setState("ready");
  }, [fetchApi]);

  useEffect(() => {
    load();
  }, [load]);

  async function decide(id: string, decision: "approve" | "deny" | "revoke") {
    const r = await fetchApi(`/identity/break-glass/${id}/${decision}`, { method: "POST", body: JSON.stringify({}) });
    const d = (r.data || {}) as { error?: string };
    if (!r.ok || d.error) {
      setError((d.error || r.error || t.decisionFailed).replace(/_/g, " "));
      return;
    }
    setError(null);
    load();
  }

  return (
    <>
      <PageHeader title={t.title} description={t.description} />
      {error ? <ErrorBanner message={error} /> : null}
      <Panel title={t.panel}>
        {state === "loading" ? (
          <Skeleton />
        ) : state === "failed" ? (
          <ErrorBanner message={t.failed} />
        ) : grants.length === 0 ? (
          <EmptyState title={t.emptyTitle} detail={t.emptyDetail} />
        ) : (
          <DataTable
            caption={t.caption}
            columns={[...t.columns]}
            rows={grants.map((g) => [
              g.reason,
              <StatusBadge key={`s-${g.id}`} status={g.status} />,
              g.expires_at || copy.consoleStates.notSet,
              g.status === "REQUESTED" ? (
                <span key={`a-${g.id}`} className="page-header-actions">
                  <Button onClick={() => decide(g.id, "approve")}>Approve</Button>
                  <Button variant="danger" onClick={() => decide(g.id, "deny")}>
                    Deny
                  </Button>
                </span>
              ) : g.status === "APPROVED" ? (
                <Button key={`w-${g.id}`} variant="danger" onClick={() => decide(g.id, "revoke")}>
                  Withdraw
                </Button>
              ) : null,
            ])}
          />
        )}
      </Panel>
    </>
  );
}
