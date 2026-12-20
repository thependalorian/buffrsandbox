"use client";

import { useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import {
  Callout,
  CodeBlock,
  DataTable,
  ErrorBanner,
  Field,
  KpiGrid,
  NotebookCellList,
  PageHeader,
  StatusBadge,
  type NotebookCell,
} from "../../../components/ui";
import { CapabilityClassNote } from "../../../components/CapabilityClassNote";

// Rebuilt 2026-09-08 against the real notebook register (docs/DESIGN_SYSTEM.md
// Section 1.7 / 2.2a): this page previously looked like a plain step wizard
// with a JSON dump per step -- "bare," not a notebook, even though
// ml-sandbox-service is genuinely a notebook stand-in. Now it renders as
// real interleaved markdown + code cells using the shared NotebookCellList
// primitive (dark register, per-cell Run + inline output), with real onRun
// handlers against the live backend -- not a decorative shell.

function asRecord(data: unknown): Record<string, unknown> {
  return data && typeof data === "object" ? (data as Record<string, unknown>) : {};
}

export default function MlPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [session, setSession] = useState<Record<string, unknown> | null>(null);
  const [run, setRun] = useState<Record<string, unknown> | null>(null);
  const [runs, setRuns] = useState<Record<string, unknown> | null>(null);
  const [busy, setBusy] = useState<"session" | "run" | "runs" | "scorecard" | "scorecards" | null>(null);
  const [scorecardForm, setScorecardForm] = useState({
    explainability_score: "0.7",
    robustness_score: "0.7",
    privacy_score: "0.9",
    fairness_score: "0.7",
    notes: "",
  });
  const [scorecards, setScorecards] = useState<Record<string, unknown> | null>(null);
  // Real Jupyter execution-count semantics (per-cell, incrementing on each
  // successful run this session -- https://jupyter-notebook.readthedocs.io/en/stable/ui_components.html):
  // a plain useState counter per cell id, not decorative.
  const [execCounts, setExecCounts] = useState<Record<string, number>>({});
  const [execSeq, setExecSeq] = useState(0);

  function markExecuted(cellId: string) {
    setExecSeq((seq) => {
      const next = seq + 1;
      setExecCounts((prev) => ({ ...prev, [cellId]: next }));
      return next;
    });
  }

  async function createSession() {
    setError(null);
    setBusy("session");
    const r = await fetchApi("/ml/sessions", {
      method: "POST",
      body: JSON.stringify({ notebook_profile: "credit-risk-basic" }),
    });
    setBusy(null);
    const data = asRecord(r.data);
    if (!r.ok) {
      setError(String(data.error || r.error || "Session create failed"));
      return;
    }
    setSession(data);
    setRun(null);
    setRuns(null);
    markExecuted("session");
  }

  async function runNotebook() {
    if (!session?.id) return;
    setError(null);
    setBusy("run");
    const r = await fetchApi(`/ml/sessions/${session.id}/notebooks/run`, {
      method: "POST",
      body: JSON.stringify({
        notebook_name: "credit-risk-basic",
        input: { features: [0.42, 0.58, 0.61, 0.49, 0.55] },
      }),
    });
    setBusy(null);
    const data = asRecord(r.data);
    if (!r.ok) {
      setError(String(data.error || r.error || "Notebook run failed"));
      return;
    }
    setRun(data);
    markExecuted("run-code");
  }

  async function loadRuns() {
    if (!session?.id) return;
    setError(null);
    setBusy("runs");
    const r = await fetchApi(`/ml/sessions/${session.id}/runs`);
    setBusy(null);
    const data = asRecord(r.data);
    if (!r.ok) {
      setError(String(data.error || r.error || "Runs load failed"));
      return;
    }
    setRuns(data);
    markExecuted("runs-code");
  }

  async function submitScorecard() {
    if (!session?.id) return;
    setError(null);
    setBusy("scorecard");
    const r = await fetchApi(`/ml/sessions/${session.id}/scorecard`, {
      method: "POST",
      body: JSON.stringify({
        explainability_score: Number(scorecardForm.explainability_score) || undefined,
        robustness_score: Number(scorecardForm.robustness_score) || undefined,
        privacy_score: Number(scorecardForm.privacy_score) || undefined,
        fairness_score: Number(scorecardForm.fairness_score) || undefined,
        notes: scorecardForm.notes || undefined,
      }),
    });
    setBusy(null);
    const data = asRecord(r.data);
    if (!r.ok) {
      setError(String(data.error || r.error || "Scorecard submit failed"));
      return;
    }
    markExecuted("scorecard-code");
    await loadScorecards();
  }

  async function loadScorecards() {
    if (!session?.id) return;
    setError(null);
    setBusy("scorecards");
    const r = await fetchApi(`/ml/sessions/${session.id}/scorecards`);
    setBusy(null);
    const data = asRecord(r.data);
    if (!r.ok) {
      setError(String(data.error || r.error || "Scorecards load failed"));
      return;
    }
    setScorecards(data);
    markExecuted("scorecards-code");
  }

  // The real response nests the payload under `output` (confirmed live
  // 2026-09-08 against the running service, not assumed).
  const runOutput = run ? asRecord(run.output) : null;
  const evaluation = runOutput ? asRecord(runOutput.evaluation) : null;
  const confusionMatrix = evaluation ? asRecord(evaluation.confusion_matrix) : null;

  const cells: NotebookCell[] = [
    {
      id: "intro",
      kind: "markdown",
      content: (
        <>
          <strong>credit-risk-basic</strong> is a structured notebook stand-in over a fixed labeled
          calibration set. Not remote JupyterHub, not arbitrary code execution: a real pipeline
          with a fixed shape, run in Postgres.
        </>
      ),
    },
    {
      id: "session",
      kind: "code",
      content: <>session = ml_sandbox.create_session(notebook_profile=&quot;credit-risk-basic&quot;)</>,
      runLabel: session ? "Re-create session" : "Create session",
      running: busy === "session",
      executionCount: execCounts["session"],
      onRun: () => void createSession(),
      output: session ? (
        <>
          <StatusBadge status={String(session.status || "READY")} />
          {"\n"}
          {JSON.stringify(session, null, 2)}
        </>
      ) : undefined,
    },
    {
      id: "run",
      kind: "markdown",
      content: (
        <>
          Score a fixed feature vector through the pipeline, then evaluate the model against a
          12-row labeled calibration set (confusion matrix, accuracy, precision, recall, AUC).
          These are real classifier metrics, not a heuristic.
        </>
      ),
    },
    {
      id: "run-code",
      kind: "code",
      content: (
        <>run = session.run(&quot;credit-risk-basic&quot;, features=[0.42, 0.58, 0.61, 0.49, 0.55])</>
      ),
      runLabel: "Run notebook",
      running: busy === "run",
      executionCount: execCounts["run-code"],
      onRun: () => void runNotebook(),
      output: runOutput ? (
        <>
          prediction: {String(runOutput.prediction || "—")} (score{" "}
          {String(runOutput.prediction_score ?? "—")})
          {"\n"}
          model: {String(runOutput.model_version || "—")}
        </>
      ) : undefined,
    },
  ];

  return (
    <>
      <PageHeader
        title="Machine learning sandbox"
        description="A fixed credit-risk-basic calibration pipeline shown as cells. Each cell calls the real service on synthetic data."
      />
      <CapabilityClassNote code="ML_NOTEBOOK" />
      <Callout title={copy.workbench.standIns.mlTitle} tone="warn">
        {copy.workbench.standIns.mlBody}
      </Callout>
      {error ? <ErrorBanner message={error} /> : null}

      {/* Virtual/Python-environment viewport (docs/DESIGN_SYSTEM.md Section
          1.7): a real device-frame bezel, not a plain content panel -- this
          is meant to look and feel like an actual notebook environment
          window, matching real Jupyter Notebook UI conventions (toolbar +
          per-cell execution count), scoped to what this stand-in actually
          does (no File/Kernel/Git menu bar -- there's no file system or
          kernel-switching here to back one). */}
      <div className="env-viewport">
        <div className="env-viewport-titlebar">
          <span className="env-viewport-dot" />
          ml-sandbox-service · credit-risk-basic
        </div>
        <NotebookCellList
          cells={cells}
          ready
          kernelLabel={session ? `Session ${String(session.id).slice(0, 8)}` : "No session"}
          kernelStatus={session ? String(session.status || "READY") : "IDLE"}
        />

      {run ? (
        <>
          {/* Explainability (docs/DESIGN_SYSTEM.md Appendix A3): the
              prediction alone is not an explanation. This panel is the
              quantitative "why trust this score" evidence, kept visually and
              structurally distinct from the reviewer's qualitative
              judgment below -- same field-name collision this pass exists
              to prevent (docs/PRD.md § AI/ML sandbox reference). */}
          <Callout title="Evaluation, computed from the pipeline run against ground truth" tone="info">
            The prediction above explains nothing on its own. These classifier metrics back it.
          </Callout>
          {evaluation ? (
            <>
              <KpiGrid
                items={[
                  { label: "Accuracy", value: String(evaluation.accuracy ?? "—") },
                  { label: "Precision", value: String(evaluation.precision ?? "—") },
                  { label: "Recall", value: String(evaluation.recall ?? "—") },
                  { label: "AUC", value: String(evaluation.auc ?? "—"), hint: "Mann-Whitney rank-sum estimator" },
                ]}
              />
              <DataTable
                caption="Confusion matrix from the evaluation"
                columns={["True positive", "False positive", "True negative", "False negative", "n"]}
                rows={[[
                  String(confusionMatrix?.true_positive ?? "—"),
                  String(confusionMatrix?.false_positive ?? "—"),
                  String(confusionMatrix?.true_negative ?? "—"),
                  String(confusionMatrix?.false_negative ?? "—"),
                  String(evaluation.n ?? "—"),
                ]]}
              />
            </>
          ) : (
            <Callout title="No evaluation object returned" tone="warn">
              This run has no quantitative evaluation attached. Do not trust the prediction alone.
            </Callout>
          )}
          <details style={{ marginTop: "1rem" }}>
            <summary>Raw response</summary>
            <CodeBlock value={run} />
          </details>
        </>
      ) : null}

        <NotebookCellList
          cells={[
            {
              id: "runs-code",
              kind: "code",
              content: <># list previous runs for this session</>,
              runLabel: "List runs",
              running: busy === "runs",
              executionCount: execCounts["runs-code"],
              onRun: () => void loadRuns(),
              output: runs ? JSON.stringify(runs, null, 2) : undefined,
            },
          ]}
          ready
        />
      </div>

      <Callout title={copy.workbench.standIns.scorecardTitle} tone="info">
        {copy.workbench.standIns.scorecardBody}
      </Callout>
      <Field id="expl-score" hint="Entered by a reviewer, from 0 to 1." label="Explainability (0-1)">
        <input
          id="expl-score"
          value={scorecardForm.explainability_score}
          onChange={(e) => setScorecardForm((f) => ({ ...f, explainability_score: e.target.value }))}
        />
      </Field>
      <Field id="robust-score" hint="Entered by a reviewer, from 0 to 1." label="Robustness (0-1)">
        <input
          id="robust-score"
          value={scorecardForm.robustness_score}
          onChange={(e) => setScorecardForm((f) => ({ ...f, robustness_score: e.target.value }))}
        />
      </Field>
      <Field id="privacy-score" hint="Entered by a reviewer, from 0 to 1." label="Privacy (0-1)">
        <input
          id="privacy-score"
          value={scorecardForm.privacy_score}
          onChange={(e) => setScorecardForm((f) => ({ ...f, privacy_score: e.target.value }))}
        />
      </Field>
      <Field id="fairness-score" hint="Entered by a reviewer, from 0 to 1." label="Fairness (0-1)">
        <input
          id="fairness-score"
          value={scorecardForm.fairness_score}
          onChange={(e) => setScorecardForm((f) => ({ ...f, fairness_score: e.target.value }))}
        />
      </Field>
      <Field id="scorecard-notes" label="Notes">
        <textarea
          id="scorecard-notes"
          value={scorecardForm.notes}
          onChange={(e) => setScorecardForm((f) => ({ ...f, notes: e.target.value }))}
          rows={3}
        />
      </Field>
      <div className="env-viewport">
        <div className="env-viewport-titlebar">
          <span className="env-viewport-dot" />
          ml-sandbox-service · reviewer scorecard
        </div>
        <NotebookCellList
          cells={[
            {
              id: "scorecard-code",
              kind: "code",
              content: <>session.submit_scorecard(explainability=…, robustness=…, privacy=…, fairness=…)</>,
              runLabel: busy === "scorecard" ? "Submitting…" : "Submit reviewer scorecard",
              running: busy === "scorecard",
              executionCount: execCounts["scorecard-code"],
              onRun: () => void submitScorecard(),
              output: undefined,
            },
            {
              id: "scorecards-code",
              kind: "code",
              content: <># list submitted reviewer scorecards</>,
              runLabel: busy === "scorecards" ? "Loading…" : "List scorecards",
              running: busy === "scorecards",
              executionCount: execCounts["scorecards-code"],
              onRun: () => void loadScorecards(),
              output: scorecards ? JSON.stringify(scorecards, null, 2) : undefined,
            },
          ]}
          ready
        />
      </div>
    </>
  );
}
