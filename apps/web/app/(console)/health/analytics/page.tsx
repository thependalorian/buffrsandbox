"use client";

import { failureMessage, LoadGate, type LoadState } from "../../../../components/domain";
import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../../lib/api";
import { copy } from "../../../../lib/copy";
import { Button, Callout, CodeBlock, ErrorBanner, PageHeader, Panel } from "../../../../components/ui";

type AggregateResult = { metric?: string; group_by?: string; buckets?: { key: string; value: number }[] };

export default function HealthAnalyticsPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [result, setResult] = useState<AggregateResult | null>(null);
  const [state, setState] = useState<LoadState>("ready");

  const run = useCallback(async () => {
    setState("loading");
    setError(null);
    setSuccess(null);
    const r = await fetchApi("/health/analytics/aggregate", {
      method: "POST",
      body: JSON.stringify({ metric: "patient_count", group_by: "sex_code" }),
    });
    if (!r.ok) {
      setError(failureMessage(r));
      setState("ready");
      return;
    }
    setResult((r.data as AggregateResult) ?? null);
    setSuccess("Aggregate computed.");
    setState("ready");
  }, [fetchApi]);

  useEffect(() => {
    // analytics is action-driven; no initial list endpoint
  }, []);

  return (
    <>
      <PageHeader
        title="Analytics (simulation)"
        description="Governed synthetic cohorts and aggregates. Invented data only."
        actions={
          <div className="page-header-actions">
            <Button variant="ghost" onClick={run}>
              Run
            </Button>
          </div>
        }
      />
      {error && <ErrorBanner message={error} />}
      {success && <Callout title="Done" tone="ok">{success}</Callout>}
      <Panel title="Run aggregate" description="Patient count grouped by sex code">
        <Button onClick={run} disabled={state === "loading"}>
          Aggregate patient count by sex
        </Button>
      </Panel>
      <LoadGate state={state} label={copy.workbench.states.loading}>
        <Panel title="Result">
          {result ? <CodeBlock value={result} /> : <p>No result yet. Run an aggregate.</p>}
        </Panel>
      </LoadGate>
    </>
  );
}