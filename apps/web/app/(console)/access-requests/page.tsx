"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { Button, DataTable, EmptyState, ErrorBanner, PageHeader, Panel, StatusBadge } from "../../../components/ui";

// The tenant side of break-glass access. The platform operator asks, and an owner or admin of
// this organisation decides. The server checks membership and role. Nothing opens without approval.
export default function AccessRequestsPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [grants, setGrants] = useState<Array<{ id: string; reason: string; status: string; expires_at?: string | null; created_at: string }>>([]);

  const load = useCallback(async () => {
    const r = await fetchApi("/identity/break-glass");
    const d = (r.data || {}) as { grants?: typeof grants };
    setGrants(Array.isArray(d.grants) ? d.grants : []);
  }, [fetchApi]);

  useEffect(() => {
    load();
  }, [load]);

  async function decide(id: string, decision: "approve" | "deny" | "revoke") {
    const r = await fetchApi(`/identity/break-glass/${id}/${decision}`, { method: "POST", body: JSON.stringify({}) });
    const d = (r.data || {}) as { error?: string };
    if (!r.ok || d.error) {
      setError((d.error || r.error || "Could not record the decision").replace(/_/g, " "));
      return;
    }
    setError(null);
    load();
  }

  return (
    <>
      <PageHeader
        title="Access requests"
        description="The platform operator asks for access to your organisation's records here. Approve only what you expect. An approved request expires after eight hours, and you may withdraw it at any time."
      />
      {error ? <ErrorBanner message={error} /> : null}
      <Panel title="Requests for your organisation">
        {grants.length === 0 ? (
          <EmptyState title="No requests" detail="No one has asked for access to your records." />
        ) : (
          <DataTable
            columns={["Reason", "Status", "Expires", ""]}
            rows={grants.map((g) => [
              g.reason,
              <StatusBadge key={`s-${g.id}`} status={g.status} />,
              g.expires_at || "not set",
              g.status === "REQUESTED" ? (
                <span key={`a-${g.id}`}>
                  <Button onClick={() => decide(g.id, "approve")}>Approve</Button>{" "}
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
