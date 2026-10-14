"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { Button, Callout, DataTable, ErrorBanner, PageHeader, Panel } from "../../../components/ui";

type Result = {
  config: { algorithm: string; offset: boolean };
  settledCount: number;
  settledValue: number;
  unsettledCount: number;
  unsettledValue: number;
  maxDelay: number;
  averageDelay: number;
  peakQueueCount: number;
  peakQueueValue: number;
  gridlockDetected: boolean;
  peakLiquidityUse: Record<string, number>;
};

type Scenario = {
  participants: Array<{ id: string; opening: number }>;
  payments: Array<{ id: string; from: string; to: string; amount: number; time: number }>;
};

const nad = (cents: number) => `N$ ${(cents / 100).toLocaleString("en-NA", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// Liquidity and gridlock simulation. Not connected to any operator. Queue entry rules and
// multilateral offsetting are compared on one scenario, so a supervisor sees what each rule does.
export default function LiquidityPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [results, setResults] = useState<Result[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetchApi("/niss/liquidity/scenario").then((r) => setScenario(r.ok ? (r.data as Scenario) : null));
  }, [fetchApi]);

  const run = useCallback(async () => {
    setBusy(true);
    const r = await fetchApi("/niss/liquidity/simulate", { method: "POST", body: JSON.stringify({}) });
    setBusy(false);
    const d = (r.data || {}) as { results?: Result[]; error?: string };
    if (!r.ok || d.error) {
      setError(d.error ? d.error.replace(/_/g, " ") : r.error || "Simulation failed");
      return;
    }
    setError(null);
    setResults(d.results || []);
  }, [fetchApi]);

  return (
    <>
      <PageHeader
        title="Liquidity and gridlock"
        description="A simulation of queued real-time gross settlement. It compares queue rules and multilateral offsetting on one scenario. It connects to no operator and uses invented participants."
      />
      {error ? <ErrorBanner message={error} /> : null}
      {scenario ? (
        <Panel title="Scenario" description="Three banks owe each other in a circle and none holds enough to pay first.">
          <DataTable
            columns={["Participant", "Opening balance"]}
            rows={scenario.participants.map((p) => [p.id, nad(p.opening)])}
          />
          <DataTable
            columns={["Payment", "From", "To", "Amount", "Time"]}
            rows={scenario.payments.map((p) => [p.id, p.from, p.to, nad(p.amount), `${p.time}:00`])}
          />
          <Button onClick={run} disabled={busy}>
            {busy ? "Running…" : "Run all four configurations"}
          </Button>
        </Panel>
      ) : null}
      {results.length > 0 ? (
        <Panel title="Results">
          {results.some((r) => r.gridlockDetected) ? (
            <Callout title="Gridlock detected" tone="warn">
              Payments sat in the queue although the participants together held enough to settle them. Offsetting releases them.
            </Callout>
          ) : null}
          <DataTable
            columns={["Queue rule", "Offsetting", "Settled", "Unsettled", "Peak queue", "Average delay"]}
            rows={results.map((r) => [
              r.config.algorithm === "FIFO" ? "First in, first out" : "Bypass",
              r.config.offset ? "On" : "Off",
              `${r.settledCount} (${nad(r.settledValue)})`,
              `${r.unsettledCount} (${nad(r.unsettledValue)})`,
              `${r.peakQueueCount} (${nad(r.peakQueueValue)})`,
              `${r.averageDelay} h`,
            ])}
          />
        </Panel>
      ) : null}
    </>
  );
}
