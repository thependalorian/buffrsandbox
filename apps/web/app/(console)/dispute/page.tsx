"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import {
  Button,
  ErrorBanner,
  KpiGrid,
  PageHeader,
  Panel,
  StatusChangeModal,
} from "../../../components/ui";
import { failureMessage, LoadGate, type LoadState } from "../../../components/domain";
import { ResourceCardGrid } from "../../../components/layouts/ResourceCardGrid";

// dispute-service (docs/DATABASE.md: dispute_*) had no console route until
// this page. Distinct from risk-service: refund/chargeback/service-issue
// lifecycle, not fraud/AML.

type DisputeCase = {
  id?: string;
  dispute_type_code?: string;
  status?: string;
  reason_code?: string;
  amount?: number;
  currency_code?: string;
  sla_due_at?: string;
};

const NEXT: Record<string, string[]> = {
  INTAKE: ["EVIDENCE", "REJECTED"],
  EVIDENCE: ["REVIEW", "REJECTED"],
  REVIEW: ["DECISION", "REJECTED"],
  DECISION: ["ADJUSTED", "CLOSED", "REJECTED"],
  ADJUSTED: ["CLOSED"],
};

export default function DisputePage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [cases, setCases] = useState<DisputeCase[]>([]);
  const [state, setState] = useState<LoadState>("loading");
  const [pending, setPending] = useState<{ id: string; status: string } | null>(null);

  const load = useCallback(async () => {
    const r = await fetchApi("/dispute/cases");
    if (!r.ok) {
      setError(failureMessage(r));
      setCases([]);
      setState("failed");
      return;
    }
    setError(null);
    const data = r.data as { cases?: DisputeCase[] };
    setCases(Array.isArray(data.cases) ? data.cases : []);
    setState("ready");
  }, [fetchApi]);

  useEffect(() => {
    load();
  }, [load]);

  async function transition(id: string, status: string, reason: string) {
    const r = await fetchApi(`/dispute/cases/${id}/transition`, {
      method: "POST",
      body: JSON.stringify({ status, reason }),
    });
    if (!r.ok) {
      setError(r.error || "Transition failed");
      return;
    }
    load();
  }

  return (
    <>
      <PageHeader
        title={copy.nav.dispute}
        description="Refund, chargeback, and service-issue cases. Evidence attaches per case before a decision is recorded . A status never changes silently."
        actions={
          <Button variant="ghost" onClick={load}>
            Refresh
          </Button>
        }
      />
      {error ? <ErrorBanner message={error} /> : null}
      <KpiGrid
        items={[
          { label: "Open cases", value: state === "ready" ? cases.length : copy.workbench.states.notLoaded, hint: "Cases loaded from the dispute service" },
          {
            label: "Awaiting decision",
            value: state === "ready" ? cases.filter((c) => c.status === "REVIEW").length : copy.workbench.states.notLoaded,
          },
        ]}
      />
      <Panel title="Case queue" description="Disputed cases on synthetic data. A decision here records an outcome. It never deletes the original payment.">
        <LoadGate state={state} label={copy.workbench.states.loading}>
        <ResourceCardGrid
          items={cases}
          keyField={(c) => c.id || ""}
          status={(c) => c.status || "UNKNOWN"}
          title={(c) => `${c.dispute_type_code || "CASE"} · ${c.id?.slice(0, 8)}`}
          meta={(c) => (
            <>
              <span>{c.reason_code || "—"}</span>
              <span>
                {c.amount != null ? `${c.amount} ${c.currency_code || copy.workbench.ledger.notRecorded}` : "—"}
              </span>
              <span>SLA {c.sla_due_at ? new Date(c.sla_due_at).toLocaleString() : "—"}</span>
            </>
          )}
          actions={(c) =>
            c.id && c.status && NEXT[c.status] ? (
              <>
                {NEXT[c.status].map((status) => (
                  <Button
                    key={status}
                    variant={status === "REJECTED" ? "danger" : "ghost"}
                    onClick={() => setPending({ id: String(c.id), status })}
                  >
                    {status}
                  </Button>
                ))}
              </>
            ) : null
          }
          emptyTitle="No open disputes"
          emptyDetail="Cases appear here once a refund, chargeback, or service-issue dispute is opened."
        />
        </LoadGate>
      </Panel>
      <StatusChangeModal pending={pending} setPending={setPending} onConfirm={transition} />
    </>
  );
}
