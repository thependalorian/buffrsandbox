"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import { Button, Callout, DataTable, EmptyState, ErrorBanner, LoadingState, PageHeader, Panel } from "../../../components/ui";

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

const text = copy.workbench.liquidity;
const states = copy.workbench.states;

// The scenario and the run have separate states: loading, failed, ready, and not yet run.
export default function LiquidityPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [scenarioState, setScenarioState] = useState<"loading" | "ready" | "failed">("loading");
  const [results, setResults] = useState<Result[] | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetchApi("/niss/liquidity/scenario").then((r) => {
      if (!r.ok) {
        setScenario(null);
        setScenarioState("failed");
        setError(r.status === 403 ? states.noPermission : r.error || text.scenarioFailed);
        return;
      }
      setScenario(r.data as Scenario);
      setScenarioState("ready");
    });
  }, [fetchApi]);

  const run = useCallback(async () => {
    setBusy(true);
    const r = await fetchApi("/niss/liquidity/simulate", { method: "POST", body: JSON.stringify({}) });
    setBusy(false);
    const d = (r.data || {}) as { results?: Result[]; error?: string };
    if (!r.ok || d.error) {
      setError(d.error ? d.error.replace(/_/g, " ") : r.error || text.simulationFailed);
      return;
    }
    setError(null);
    setResults(d.results || []);
  }, [fetchApi]);

  return (
    <>
      <PageHeader title={text.title} description={text.description} />
      <Callout title={copy.workbench.rails.simulationTitle}>{copy.workbench.rails.simulationBody}</Callout>
      {error ? <ErrorBanner message={error} /> : null}
      {scenarioState === "loading" ? <LoadingState label={text.loadingLabel} /> : null}
      {scenario ? (
        <Panel title={text.scenarioTitle} description={text.scenarioDescription}>
          <DataTable
            caption={text.participantsCaption}
            columns={[...text.columnsParticipants]}
            rows={scenario.participants.map((p) => [p.id, nad(p.opening)])}
          />
          <DataTable
            caption={text.paymentsCaption}
            columns={[...text.columnsPayments]}
            rows={scenario.payments.map((p) => [p.id, p.from, p.to, nad(p.amount), `${p.time}:00`])}
          />
          <Button onClick={run} disabled={busy}>
            {busy ? text.running : text.run}
          </Button>
        </Panel>
      ) : null}
      {scenario && results === null ? <EmptyState title={text.resultsEmptyTitle} detail={text.resultsEmptyDetail} /> : null}
      {results ? (
        <Panel title={text.resultsTitle}>
          {results.some((r) => r.gridlockDetected) ? (
            <Callout title={text.gridlockTitle} tone="warn">
              {text.gridlockBody}
            </Callout>
          ) : (
            <Callout title={text.noGridlockTitle}>{text.noGridlockBody}</Callout>
          )}
          <DataTable
            caption={text.resultsCaption}
            columns={[...text.columnsResults]}
            rows={results.map((r) => [
              r.config.algorithm === "FIFO" ? text.fifo : text.bypass,
              r.config.offset ? text.on : text.off,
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
