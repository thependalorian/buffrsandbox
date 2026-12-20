"use client";

import { failureMessage, LoadGate, type LoadState } from "../../../../components/domain";
import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../../lib/api";
import { copy } from "../../../../lib/copy";
import { Button, Callout, ErrorBanner, Field, PageHeader, Panel } from "../../../../components/ui";

export default function HealthClinicianPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [patientRef, setPatientRef] = useState("");
  const [state, setState] = useState<LoadState>("ready");

  const resetMsg = () => {
    setError(null);
    setSuccess(null);
  };

  const run = async (label: string, path: string, body: unknown) => {
    if (!patientRef.trim()) return;
    resetMsg();
    const r = await fetchApi(path, { method: "POST", body: JSON.stringify(body) });
    if (r.ok) setSuccess(`${label} recorded.`);
    else setError(failureMessage(r));
  };

  const createEncounter = () =>
    run("Encounter", `/health/patients/${encodeURIComponent(patientRef.trim())}/encounters`, {
      encounter_type_code: "CONSULTATION",
      started_at: new Date().toISOString(),
    });
  const createCondition = () =>
    run("Condition", `/health/patients/${encodeURIComponent(patientRef.trim())}/conditions`, {
      code: "J06.9",
      status_code: "ACTIVE",
    });
  const createObservation = () =>
    run("Observation", `/health/patients/${encodeURIComponent(patientRef.trim())}/observations`, {
      code: "8310-5",
      value_text: "37.0",
      unit: "Cel",
    });
  const createMedication = () =>
    run("Medication", `/health/patients/${encodeURIComponent(patientRef.trim())}/medications`, {
      code: "RX-001",
      status_code: "ACTIVE",
    });
  const createCarePlan = () =>
    run("Care plan", `/health/patients/${encodeURIComponent(patientRef.trim())}/care-plans`, {
      title: "Synthetic care plan",
    });
  const createDocument = () =>
    run("Document", `/health/patients/${encodeURIComponent(patientRef.trim())}/documents`, {
      title: "Synthetic document",
      content: "note",
    });
  const createAmendment = () =>
    run("Amendment", `/health/patients/${encodeURIComponent(patientRef.trim())}/amendments`, {
      reason: "correction",
      field: "note",
    });

  return (
    <>
      <PageHeader
        title="Clinician workbench (simulation)"
        description="Synthetic encounter creation, orders and record amendment. Invented data only."
      />
      {error && <ErrorBanner message={error} />}
      {success && <Callout title="Done" tone="ok">{success}</Callout>}
      <Panel title="Patient context">
        <Field id="pr" label="Patient ref">
          <input id="pr" value={patientRef} onChange={(e) => setPatientRef(e.target.value)} />
        </Field>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button onClick={createEncounter} disabled={!patientRef.trim()}>
            Create encounter
          </Button>
          <Button onClick={createCondition} disabled={!patientRef.trim()}>
            Add condition
          </Button>
          <Button onClick={createObservation} disabled={!patientRef.trim()}>
            Add observation
          </Button>
          <Button onClick={createMedication} disabled={!patientRef.trim()}>
            Add medication
          </Button>
          <Button onClick={createCarePlan} disabled={!patientRef.trim()}>
            Create care plan
          </Button>
          <Button onClick={createDocument} disabled={!patientRef.trim()}>
            Create document
          </Button>
          <Button onClick={createAmendment} disabled={!patientRef.trim()}>
            Create amendment
          </Button>
        </div>
      </Panel>
      <LoadGate state={state} label={copy.workbench.states.loading}>
        <Panel title="Note">
          <p>Open the synthetic patient record page to view the longitudinal timeline.</p>
        </Panel>
      </LoadGate>
    </>
  );
}