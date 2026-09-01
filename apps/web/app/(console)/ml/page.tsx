"use client";

import { useState } from "react";
import { useApi } from "../../../lib/api";
import {
  Button,
  Callout,
  CodeBlock,
  ErrorBanner,
  PageHeader,
  Panel,
  StatusBadge,
  Steps,
} from "../../../components/ui";

function asRecord(data: unknown): Record<string, unknown> {
  return data && typeof data === "object" ? (data as Record<string, unknown>) : {};
}

export default function MlPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [session, setSession] = useState<Record<string, unknown> | null>(null);
  const [run, setRun] = useState<Record<string, unknown> | null>(null);
  const [runs, setRuns] = useState<Record<string, unknown> | null>(null);

  async function createSession() {
    setError(null);
    const r = await fetchApi("/ml/sessions", {
      method: "POST",
      body: JSON.stringify({ notebook_profile: "credit-risk-basic" }),
    });
    const data = asRecord(r.data);
    if (!r.ok) {
      setError(String(data.error || r.error || "Session create failed"));
      return;
    }
    setSession(data);
    setRun(null);
    setRuns(null);
    setStep(1);
  }

  async function runNotebook() {
    if (!session?.id) return;
    setError(null);
    const r = await fetchApi(`/ml/sessions/${session.id}/notebooks/run`, {
      method: "POST",
      body: JSON.stringify({
        notebook_name: "credit-risk-basic",
        input: { features: [0.42, 0.58, 0.61, 0.49, 0.55] },
      }),
    });
    const data = asRecord(r.data);
    if (!r.ok) {
      setError(String(data.error || r.error || "Notebook run failed"));
      return;
    }
    setRun(data);
    setStep(2);
  }

  async function loadRuns() {
    if (!session?.id) return;
    setError(null);
    const r = await fetchApi(`/ml/sessions/${session.id}/runs`);
    const data = asRecord(r.data);
    if (!r.ok) {
      setError(String(data.error || r.error || "Runs load failed"));
      return;
    }
    setRuns(data);
    setStep(3);
  }

  return (
    <>
      <PageHeader
        title="Machine learning sandbox"
        description="Structured notebook stand-in: provision session, run scoring pipeline, review outputs."
      />
      {error ? <ErrorBanner message={error} /> : null}
      <Callout title="Sandbox only" tone="info">
        Fixed scoring pipeline stored in Postgres. Not remote JupyterHub or arbitrary code execution.
      </Callout>
      <Steps items={["Session", "Run notebook", "History"]} current={step} />

      <Panel title="1. Provision session">
        <Button onClick={() => void createSession()}>Create machine learning session</Button>
        {session ? (
          <div style={{ marginTop: "1rem" }}>
            <StatusBadge status={String(session.status || "READY")} />
            <CodeBlock value={session} />
          </div>
        ) : null}
      </Panel>

      <Panel title="2. Run notebook">
        <Button variant="ghost" disabled={!session} onClick={() => void runNotebook()}>
          Run credit-risk-basic
        </Button>
        {run ? <CodeBlock value={run} /> : null}
      </Panel>

      <Panel title="3. Run history">
        <Button variant="ghost" disabled={!session} onClick={() => void loadRuns()}>
          List runs
        </Button>
        {runs ? <CodeBlock value={runs} /> : null}
      </Panel>
    </>
  );
}
