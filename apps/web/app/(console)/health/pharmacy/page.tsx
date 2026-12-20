"use client";

import { failureMessage, LoadGate, type LoadState } from "../../../../components/domain";
import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../../lib/api";
import { copy } from "../../../../lib/copy";
import { Button, Callout, DataTable, ErrorBanner, Field, PageHeader, Panel } from "../../../../components/ui";

type SafetyResult = { safe?: boolean; conflicts?: string[] };

export default function HealthPharmacyPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [patientRef, setPatientRef] = useState("");
  const [state, setState] = useState<LoadState>("ready");
  const [safety, setSafety] = useState<SafetyResult | null>(null);

  const resetMsg = () => {
    setError(null);
    setSuccess(null);
  };

  const createDispense = async () => {
    if (!patientRef.trim()) return;
    resetMsg();
    const r = await fetchApi(`/health/patients/${encodeURIComponent(patientRef.trim())}/medication-dispenses`, {
      method: "POST",
      body: JSON.stringify({ medication_code: "RX-001", quantity: 1 }),
    });
    if (r.ok) setSuccess("Dispense created.");
    else setError(failureMessage(r));
  };
  const createInteraction = async () => {
    if (!patientRef.trim()) return;
    resetMsg();
    const r = await fetchApi(`/health/patients/${encodeURIComponent(patientRef.trim())}/medication-interactions`, {
      method: "POST",
      body: JSON.stringify({ code_a: "RX-001", code_b: "RX-002", severity: "MODERATE" }),
    });
    if (r.ok) setSuccess("Interaction recorded.");
    else setError(failureMessage(r));
  };
  const runSafetyCheck = async () => {
    if (!patientRef.trim()) return;
    resetMsg();
    const r = await fetchApi(`/health/patients/${encodeURIComponent(patientRef.trim())}/allergy-safety-check`, {
      method: "POST",
      body: JSON.stringify({ medication_code: "RX-001" }),
    });
    if (!r.ok) {
      setError(failureMessage(r));
      return;
    }
    setSafety((r.data as SafetyResult) ?? null);
    setSuccess("Allergy safety check completed.");
  };

  return (
    <>
      <PageHeader
        title="Pharmacy and medication (simulation)"
        description="Synthetic prescriptions, dispensing and interaction flags. Invented data only."
      />
      {error && <ErrorBanner message={error} />}
      {success && <Callout title="Done" tone="ok">{success}</Callout>}
      <Panel title="Patient context">
        <Field id="pr" label="Patient ref">
          <input id="pr" value={patientRef} onChange={(e) => setPatientRef(e.target.value)} />
        </Field>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button onClick={createDispense} disabled={!patientRef.trim()}>
            Create dispense
          </Button>
          <Button onClick={createInteraction} disabled={!patientRef.trim()}>
            Record interaction
          </Button>
          <Button variant="ghost" onClick={runSafetyCheck} disabled={!patientRef.trim()}>
            Allergy safety check
          </Button>
        </div>
      </Panel>
      <LoadGate state={state} label={copy.workbench.states.loading}>
        <Panel title="Allergy safety result">
          {safety ? (
            <DataTable
              caption="Allergy safety"
              columns={["Field", "Value"]}
              rows={Object.entries(safety).map(([k, v]) => [k, String(v ?? "—")])}
            />
          ) : (
            <p>No safety check run yet.</p>
          )}
        </Panel>
        <Panel title="Note">
          <p>
            Dispense lifecycle (dispense, cancel, reconcile) and interaction review endpoints exist on the
            backend. Use the developer portal to exercise them.
          </p>
        </Panel>
      </LoadGate>
    </>
  );
}