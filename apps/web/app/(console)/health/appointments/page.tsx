"use client";

import { failureMessage, LoadGate, type LoadState } from "../../../../components/domain";
import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../../lib/api";
import { copy } from "../../../../lib/copy";
import { Button, Callout, ErrorBanner, Field, PageHeader, Panel } from "../../../../components/ui";

export default function HealthAppointmentsPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [patientRef, setPatientRef] = useState("");
  const [reason, setReason] = useState("");
  const [state, setState] = useState<LoadState>("ready");

  const resetMsg = () => {
    setError(null);
    setSuccess(null);
  };

  const createReferral = async () => {
    if (!patientRef.trim()) return;
    resetMsg();
    const r = await fetchApi(`/health/patients/${encodeURIComponent(patientRef.trim())}/referrals`, {
      method: "POST",
      body: JSON.stringify({ reason: reason.trim() || "synthetic referral", target_provider_ref: "P-PROV-1" }),
    });
    if (r.ok) setSuccess("Referral created.");
    else setError(failureMessage(r));
  };
  const createAppointment = async () => {
    if (!patientRef.trim()) return;
    resetMsg();
    const r = await fetchApi(`/health/patients/${encodeURIComponent(patientRef.trim())}/appointments`, {
      method: "POST",
      body: JSON.stringify({ scheduled_at: new Date(Date.now() + 86400000).toISOString(), reason: reason.trim() || "synthetic visit" }),
    });
    if (r.ok) setSuccess("Appointment created.");
    else setError(failureMessage(r));
  };
  const createTelehealth = async () => {
    if (!patientRef.trim()) return;
    resetMsg();
    const r = await fetchApi(`/health/patients/${encodeURIComponent(patientRef.trim())}/telehealth-sessions`, {
      method: "POST",
      body: JSON.stringify({ scheduled_at: new Date(Date.now() + 86400000).toISOString(), reason: reason.trim() || "synthetic telehealth" }),
    });
    if (r.ok) setSuccess("Telehealth session created.");
    else setError(failureMessage(r));
  };

  return (
    <>
      <PageHeader
        title="Appointments, referrals and telehealth (simulation)"
        description="Synthetic scheduling and care coordination. Invented data only."
      />
      {error && <ErrorBanner message={error} />}
      {success && <Callout title="Done" tone="ok">{success}</Callout>}
      <Panel title="Patient context">
        <Field id="pr" label="Patient ref">
          <input id="pr" value={patientRef} onChange={(e) => setPatientRef(e.target.value)} />
        </Field>
        <Field id="rs" label="Reason">
          <input id="rs" value={reason} onChange={(e) => setReason(e.target.value)} />
        </Field>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button onClick={createReferral} disabled={!patientRef.trim()}>
            Create referral
          </Button>
          <Button onClick={createAppointment} disabled={!patientRef.trim()}>
            Create appointment
          </Button>
          <Button onClick={createTelehealth} disabled={!patientRef.trim()}>
            Create telehealth session
          </Button>
        </div>
      </Panel>
      <LoadGate state={state} label={copy.workbench.states.loading}>
        <Panel title="Note">
          <p>Referrals, appointments and telehealth sessions are created on the backend. Open the patient record to review.</p>
        </Panel>
      </LoadGate>
    </>
  );
}