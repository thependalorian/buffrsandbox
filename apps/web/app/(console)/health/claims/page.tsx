"use client";

import { failureMessage, LoadGate, type LoadState } from "../../../../components/domain";
import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../../lib/api";
import { copy } from "../../../../lib/copy";
import { Button, Callout, ErrorBanner, Field, PageHeader, Panel } from "../../../../components/ui";

export default function HealthClaimsPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [patientRef, setPatientRef] = useState("");
  const [claimId, setClaimId] = useState("");
  const [state, setState] = useState<LoadState>("ready");

  const resetMsg = () => {
    setError(null);
    setSuccess(null);
  };

  const createScheme = async () => {
    resetMsg();
    const r = await fetchApi("/health/medical-aid-schemes", {
      method: "POST",
      body: JSON.stringify({ name: "Synthetic scheme", code: "SYN-SCHEME" }),
    });
    if (r.ok) setSuccess("Scheme created.");
    else setError(failureMessage(r));
  };
  const addMember = async () => {
    if (!patientRef.trim()) return;
    resetMsg();
    const r = await fetchApi(`/health/patients/${encodeURIComponent(patientRef.trim())}/medical-aid-members`, {
      method: "POST",
      body: JSON.stringify({ scheme_code: "SYN-SCHEME", member_number: "M-001" }),
    });
    if (r.ok) setSuccess("Member added.");
    else setError(failureMessage(r));
  };
  const createClaim = async () => {
    if (!patientRef.trim()) return;
    resetMsg();
    const r = await fetchApi(`/health/patients/${encodeURIComponent(patientRef.trim())}/claims`, {
      method: "POST",
      body: JSON.stringify({ amount: 100, currency_code: "NAD", claim_type: "CONSULTATION" }),
    });
    if (r.ok) {
      const d = r.data as { id?: string };
      if (d?.id) setClaimId(d.id);
      setSuccess("Claim created.");
    } else setError(failureMessage(r));
  };
  const adjudicate = async (decision: "APPROVED" | "REJECTED") => {
    if (!claimId.trim()) return;
    resetMsg();
    const r = await fetchApi(`/health/claims/${encodeURIComponent(claimId.trim())}/adjudicate`, {
      method: "POST",
      body: JSON.stringify({ decision }),
    });
    if (r.ok) setSuccess(`Claim ${decision.toLowerCase()}.`);
    else setError(failureMessage(r));
  };
  const pay = async () => {
    if (!claimId.trim()) return;
    resetMsg();
    const r = await fetchApi(`/health/claims/${encodeURIComponent(claimId.trim())}/pay`, { method: "POST", body: JSON.stringify({}) });
    if (r.ok) setSuccess("Claim paid.");
    else setError(failureMessage(r));
  };
  const reverse = async () => {
    if (!claimId.trim()) return;
    resetMsg();
    const r = await fetchApi(`/health/claims/${encodeURIComponent(claimId.trim())}/reverse`, { method: "POST", body: JSON.stringify({ reason: "operator reversal" }) });
    if (r.ok) setSuccess("Claim reversed.");
    else setError(failureMessage(r));
  };
  const eligibility = async () => {
    if (!patientRef.trim()) return;
    resetMsg();
    const r = await fetchApi(`/health/patients/${encodeURIComponent(patientRef.trim())}/eligibility-inquiry`, {
      method: "POST",
      body: JSON.stringify({ scheme_code: "SYN-SCHEME" }),
    });
    if (r.ok) setSuccess("Eligibility inquiry completed.");
    else setError(failureMessage(r));
  };

  return (
    <>
      <PageHeader
        title="Medical aid and claims (simulation)"
        description="Synthetic coverage, authorisations and claims. Invented data only."
      />
      {error && <ErrorBanner message={error} />}
      {success && <Callout title="Done" tone="ok">{success}</Callout>}
      <Panel title="Patient and claim context">
        <Field id="pr" label="Patient ref">
          <input id="pr" value={patientRef} onChange={(e) => setPatientRef(e.target.value)} />
        </Field>
        <Field id="cid" label="Claim id">
          <input id="cid" value={claimId} onChange={(e) => setClaimId(e.target.value)} />
        </Field>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button onClick={createScheme}>Create scheme</Button>
          <Button onClick={addMember} disabled={!patientRef.trim()}>
            Add member
          </Button>
          <Button onClick={createClaim} disabled={!patientRef.trim()}>
            Create claim
          </Button>
          <Button variant="ghost" onClick={eligibility} disabled={!patientRef.trim()}>
            Eligibility inquiry
          </Button>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
          <Button onClick={() => adjudicate("APPROVED")} disabled={!claimId.trim()}>
            Adjudicate approve
          </Button>
          <Button onClick={() => adjudicate("REJECTED")} disabled={!claimId.trim()}>
            Adjudicate reject
          </Button>
          <Button onClick={pay} disabled={!claimId.trim()}>
            Pay
          </Button>
          <Button variant="danger" onClick={reverse} disabled={!claimId.trim()}>
            Reverse
          </Button>
        </div>
      </Panel>
      <LoadGate state={state} label={copy.workbench.states.loading}>
        <Panel title="Note">
          <p>Claim adjudication, payment and reversal endpoints run on the backend. Results appear in the response.</p>
        </Panel>
      </LoadGate>
    </>
  );
}