"use client";

import { failureMessage, LoadGate, type LoadState } from "../../../../components/domain";
import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../../lib/api";
import { copy } from "../../../../lib/copy";
import { Button, Callout, DataTable, ErrorBanner, Field, PageHeader, Panel } from "../../../../components/ui";

type Row = Record<string, unknown>;

export default function HealthImpairmentPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [state, setState] = useState<LoadState>("loading");
  const [assessments, setAssessments] = useState<Row[]>([]);
  const [assessmentRef, setAssessmentRef] = useState("");
  const [memberRef, setMemberRef] = useState("");
  const [assessmentId, setAssessmentId] = useState("");
  const [adlItem, setAdlItem] = useState("");
  const [adlScore, setAdlScore] = useState("0");
  const [level, setLevel] = useState("");

  const resetMsg = () => {
    setError(null);
    setSuccess(null);
  };

  const load = useCallback(async () => {
    setState("loading");
    setError(null);
    try {
      const r = await fetchApi("/health/impairment-assessments");
      if (r.ok) setAssessments(((r.data as { assessments?: Row[] })?.assessments) || []);
      setState("ready");
    } catch {
      setError("Impairment service failed to load.");
      setState("failed");
    }
  }, [fetchApi]);

  useEffect(() => {
    void load();
  }, [load]);

  const create = async () => {
    resetMsg();
    const r = await fetchApi("/health/impairment-assessments", {
      method: "POST",
      body: JSON.stringify({ assessment_ref: assessmentRef, insured_member_ref: memberRef, impairment_type_code: "FUNCTIONAL_IMPAIRMENT", adl_scale_code: "FUNCTIONAL_IMPAIRMENT" }),
    });
    if (r.ok) {
      const d = r.data as { id?: string };
      if (d?.id) setAssessmentId(d.id);
      setSuccess("Assessment created.");
      void load();
    } else setError(failureMessage(r));
  };

  const addScore = async () => {
    if (!assessmentId.trim() || !adlItem.trim()) return;
    resetMsg();
    const r = await fetchApi(`/health/impairment-assessments/${encodeURIComponent(assessmentId.trim())}/adl-scores`, {
      method: "POST",
      body: JSON.stringify({ adl_item_code: adlItem, score: Number(adlScore) || 0 }),
    });
    if (r.ok) setSuccess("ADL score recorded.");
    else setError(failureMessage(r));
  };

  const finalise = async () => {
    if (!assessmentId.trim()) return;
    resetMsg();
    const r = await fetchApi(`/health/impairment-assessments/${encodeURIComponent(assessmentId.trim())}/finalise`, {
      method: "POST",
      body: JSON.stringify({ impairment_level_code: level || null, outcome_summary: "synthetic finalisation" }),
    });
    if (r.ok) {
      setSuccess("Assessment finalised.");
      void load();
    } else setError(failureMessage(r));
  };

  return (
    <>
      <PageHeader title="Impairment assessment simulation" description="Synthetic ADL scores and impairment decisions. Invented data only." />
      {error && <ErrorBanner message={error} />}
      {success && <Callout title="Done" tone="ok">{success}</Callout>}
      <Panel title="Create assessment">
        <Field id="ar" label="Assessment ref">
          <input id="ar" value={assessmentRef} onChange={(e) => setAssessmentRef(e.target.value)} />
        </Field>
        <Field id="mr" label="Insured member ref">
          <input id="mr" value={memberRef} onChange={(e) => setMemberRef(e.target.value)} />
        </Field>
        <Button onClick={create} disabled={!assessmentRef.trim() || !memberRef.trim()}>
          Create assessment
        </Button>
      </Panel>
      <Panel title="Score and finalise">
        <Field id="ai" label="Assessment id">
          <input id="ai" value={assessmentId} onChange={(e) => setAssessmentId(e.target.value)} />
        </Field>
        <Field id="item" label="ADL item code">
          <input id="item" value={adlItem} onChange={(e) => setAdlItem(e.target.value)} />
        </Field>
        <Field id="sc" label="Score">
          <input id="sc" value={adlScore} onChange={(e) => setAdlScore(e.target.value)} />
        </Field>
        <Field id="lvl" label="Impairment level code">
          <input id="lvl" value={level} onChange={(e) => setLevel(e.target.value)} />
        </Field>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button onClick={addScore} disabled={!assessmentId.trim() || !adlItem.trim()}>
            Add ADL score
          </Button>
          <Button onClick={finalise} disabled={!assessmentId.trim()}>
            Finalise
          </Button>
        </div>
      </Panel>
      <LoadGate state={state} label={copy.workbench.states.loading}>
        <Panel title="Assessments">
          <DataTable caption="Assessments" columns={["ref", "member", "type", "adl score", "level", "status"]} rows={assessments.map((a) => [String(a.assessment_ref ?? ""), String(a.insured_member_ref ?? ""), String(a.impairment_type_code ?? ""), String(a.total_adl_score ?? ""), String(a.impairment_level_code ?? ""), String(a.status ?? "")])} />
        </Panel>
      </LoadGate>
    </>
  );
}