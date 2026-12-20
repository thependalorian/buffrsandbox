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

type Match = {
  id?: string;
  a_ref?: string;
  b_ref?: string;
  a_given?: string;
  a_family?: string;
  b_given?: string;
  b_family?: string;
  match_type_code?: string;
  score?: number;
  status_code?: string;
};

export default function HealthMatchReviewPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<Match[]>([]);
  const [state, setState] = useState<LoadState>("loading");
  const [statusFilter, setStatusFilter] = useState("");

  const load = useCallback(async () => {
    setState("loading");
    setError(null);
    const qs = statusFilter.trim() ? `?status=${encodeURIComponent(statusFilter.trim())}` : "";
    const r = await fetchApi(`/health/match-review${qs}`);
    if (!r.ok) {
      setError(failureMessage(r));
      setItems([]);
      setState("failed");
      return;
    }
    const data = r.data as { matches?: Match[] };
    setItems(Array.isArray(data?.matches) ? data.matches : []);
    setState("ready");
  }, [fetchApi, statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  async function decide(id: string, decision: "CONFIRMED" | "REJECTED") {
    const reason = window.prompt(`Reason for ${decision.toLowerCase()}`);
    if (!reason || !reason.trim()) {
      setError(`${decision} requires a reason`);
      return;
    }
    const r = await fetchApi(`/health/match-review/${id}/decide`, {
      method: "POST",
      body: JSON.stringify({ decision, reason: reason.trim() }),
    });
    if (!r.ok) {
      setError(failureMessage(r));
      return;
    }
    load();
  }

  return (
    <>
      <PageHeader
        title="Synthetic MPI match review"
        description="Ambiguous patient matches awaiting human review. Invented records only."
        actions={
          <div className="page-header-actions">
            <Button variant="ghost" onClick={load}>
              Refresh
            </Button>
          </div>
        }
      />
      {error ? <ErrorBanner message={error} /> : null}
      <Panel title="Filter" description="Filter by status">
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All</option>
          <option value="PENDING">Pending</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="REJECTED">Rejected</option>
        </select>
        <Button onClick={load}>Apply</Button>
      </Panel>
      <LoadGate state={state} label={copy.workbench.states.loading}>
        <KpiGrid items={[{ label: "Matches", value: items.length }]} />
      </LoadGate>
      <LoadGate state={state} label={copy.workbench.states.loading}>
        <DataTable
          caption="Patient matches"
          columns={["A", "B", "Type", "Score", "Status", ""]}
          rows={items.map((m) => [
            `${m.a_given || ""} ${m.a_family || ""} (${m.a_ref || ""})`,
            `${m.b_given || ""} ${m.b_family || ""} (${m.b_ref || ""})`,
            m.match_type_code || "—",
            m.score ?? "—",
            <StatusBadge key="s" status={m.status_code || "UNKNOWN"} />,
            m.status_code === "PENDING" ? (
              <>
                <Button key="c" variant="ghost" onClick={() => decide(String(m.id), "CONFIRMED")}>
                  Confirm
                </Button>
                <Button key="r" variant="danger" onClick={() => decide(String(m.id), "REJECTED")}>
                  Reject
                </Button>
              </>
            ) : (
              "—"
            ),
          ])}
        />
      </LoadGate>
    </>
  );
}