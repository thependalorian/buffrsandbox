"use client";

import { failureMessage, LoadGate, type LoadState } from "../../../../components/domain";
import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../../lib/api";
import { copy } from "../../../../lib/copy";
import { Button, Callout, ErrorBanner, Field, PageHeader, Panel } from "../../../../components/ui";

export default function HealthPatientAccessPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [patientRef, setPatientRef] = useState("");
  const [delegationId, setDelegationId] = useState("");
  const [correctionId, setCorrectionId] = useState("");
  const [deletionId, setDeletionId] = useState("");
  const [state, setState] = useState<LoadState>("ready");

  const resetMsg = () => {
    setError(null);
    setSuccess(null);
  };

  const createDelegation = async () => {
    if (!patientRef.trim()) return;
    resetMsg();
    const r = await fetchApi(`/health/patients/${encodeURIComponent(patientRef.trim())}/delegations`, {
      method: "POST",
      body: JSON.stringify({ delegate_ref: "REP-001", scope_code: "HEALTH_ALL" }),
    });
    if (r.ok) {
      const d = r.data as { id?: string };
      if (d?.id) setDelegationId(d.id);
      setSuccess("Delegation created.");
    } else setError(failureMessage(r));
  };
  const revokeDelegation = async () => {
    if (!delegationId.trim()) return;
    resetMsg();
    const r = await fetchApi(`/health/delegations/${encodeURIComponent(delegationId.trim())}/revoke`, {
      method: "POST",
      body: JSON.stringify({ reason: "operator request" }),
    });
    if (r.ok) setSuccess("Delegation revoked.");
    else setError(failureMessage(r));
  };
  const createCorrection = async () => {
    if (!patientRef.trim()) return;
    resetMsg();
    const r = await fetchApi(`/health/patients/${encodeURIComponent(patientRef.trim())}/correction-requests`, {
      method: "POST",
      body: JSON.stringify({ field: "given_name", requested_value: "Corrected", reason: "patient request" }),
    });
    if (r.ok) {
      const d = r.data as { id?: string };
      if (d?.id) setCorrectionId(d.id);
      setSuccess("Correction request created.");
    } else setError(failureMessage(r));
  };
  const approveCorrection = async () => {
    if (!correctionId.trim()) return;
    resetMsg();
    const r = await fetchApi(`/health/correction-requests/${encodeURIComponent(correctionId.trim())}/approve`, {
      method: "POST",
      body: JSON.stringify({}),
    });
    if (r.ok) setSuccess("Correction approved.");
    else setError(failureMessage(r));
  };
  const rejectCorrection = async () => {
    if (!correctionId.trim()) return;
    resetMsg();
    const r = await fetchApi(`/health/correction-requests/${encodeURIComponent(correctionId.trim())}/reject`, {
      method: "POST",
      body: JSON.stringify({ reason: "operator review" }),
    });
    if (r.ok) setSuccess("Correction rejected.");
    else setError(failureMessage(r));
  };
  const createDeletion = async () => {
    if (!patientRef.trim()) return;
    resetMsg();
    const r = await fetchApi("/health/deletion-requests", {
      method: "POST",
      body: JSON.stringify({ patient_ref: patientRef.trim(), reason: "patient request" }),
    });
    if (r.ok) {
      const d = r.data as { id?: string };
      if (d?.id) setDeletionId(d.id);
      setSuccess("Deletion request created.");
    } else setError(failureMessage(r));
  };
  const approveDeletion = async () => {
    if (!deletionId.trim()) return;
    resetMsg();
    const r = await fetchApi(`/health/deletion-requests/${encodeURIComponent(deletionId.trim())}/approve`, {
      method: "POST",
      body: JSON.stringify({}),
    });
    if (r.ok) setSuccess("Deletion approved.");
    else setError(failureMessage(r));
  };
  const rejectDeletion = async () => {
    if (!deletionId.trim()) return;
    resetMsg();
    const r = await fetchApi(`/health/deletion-requests/${encodeURIComponent(deletionId.trim())}/reject`, {
      method: "POST",
      body: JSON.stringify({ reason: "operator review" }),
    });
    if (r.ok) setSuccess("Deletion rejected.");
    else setError(failureMessage(r));
  };

  return (
    <>
      <PageHeader
        title="Patient/representative access (simulation)"
        description="Synthetic record access, consent grants, correction and deletion requests. Invented data only."
      />
      {error && <ErrorBanner message={error} />}
      {success && <Callout title="Done" tone="ok">{success}</Callout>}
      <Panel title="Patient context">
        <Field id="pr" label="Patient ref">
          <input id="pr" value={patientRef} onChange={(e) => setPatientRef(e.target.value)} />
        </Field>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button onClick={createDelegation} disabled={!patientRef.trim()}>
            Create delegation
          </Button>
          <Button onClick={createCorrection} disabled={!patientRef.trim()}>
            Request correction
          </Button>
          <Button onClick={createDeletion} disabled={!patientRef.trim()}>
            Request deletion
          </Button>
        </div>
      </Panel>
      <Panel title="Delegation rights">
        <Field id="did" label="Delegation id">
          <input id="did" value={delegationId} onChange={(e) => setDelegationId(e.target.value)} />
        </Field>
        <Button onClick={revokeDelegation} disabled={!delegationId.trim()}>
          Revoke delegation
        </Button>
      </Panel>
      <Panel title="Correction rights">
        <Field id="cid" label="Correction request id">
          <input id="cid" value={correctionId} onChange={(e) => setCorrectionId(e.target.value)} />
        </Field>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button onClick={approveCorrection} disabled={!correctionId.trim()}>
            Approve
          </Button>
          <Button variant="danger" onClick={rejectCorrection} disabled={!correctionId.trim()}>
            Reject
          </Button>
        </div>
      </Panel>
      <Panel title="Deletion rights">
        <Field id="delid" label="Deletion request id">
          <input id="delid" value={deletionId} onChange={(e) => setDeletionId(e.target.value)} />
        </Field>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button onClick={approveDeletion} disabled={!deletionId.trim()}>
            Approve
          </Button>
          <Button variant="danger" onClick={rejectDeletion} disabled={!deletionId.trim()}>
            Reject
          </Button>
        </div>
      </Panel>
      <LoadGate state={state} label={copy.workbench.states.loading}>
        <Panel title="Note">
          <p>Access history and consent grants are visible on the consent console and patient record pages.</p>
        </Panel>
      </LoadGate>
    </>
  );
}