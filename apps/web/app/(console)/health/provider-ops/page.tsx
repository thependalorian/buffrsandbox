"use client";

import { failureMessage, LoadGate, type LoadState } from "../../../../components/domain";
import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../../lib/api";
import { copy } from "../../../../lib/copy";
import { Button, Callout, ErrorBanner, Field, PageHeader, Panel } from "../../../../components/ui";

export default function HealthProviderOpsPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [providerRef, setProviderRef] = useState("");
  const [practitionerRef, setPractitionerRef] = useState("");
  const [affiliationId, setAffiliationId] = useState("");
  const [credentialId, setCredentialId] = useState("");
  const [state, setState] = useState<LoadState>("ready");

  const resetMsg = () => {
    setError(null);
    setSuccess(null);
  };

  const createAffiliation = async () => {
    if (!providerRef.trim() || !practitionerRef.trim()) return;
    resetMsg();
    const r = await fetchApi("/health-providers/affiliations", {
      method: "POST",
      body: JSON.stringify({
        provider_ref: providerRef.trim(),
        practitioner_ref: practitionerRef.trim(),
        role_code: "CLINICIAN",
      }),
    });
    if (r.ok) {
      const d = r.data as { id?: string };
      if (d?.id) setAffiliationId(d.id);
      setSuccess("Affiliation created.");
    } else setError(failureMessage(r));
  };
  const endAffiliation = async () => {
    if (!affiliationId.trim()) return;
    resetMsg();
    const r = await fetchApi(`/health-providers/affiliations/${encodeURIComponent(affiliationId.trim())}/end`, {
      method: "POST",
      body: JSON.stringify({ reason: "operator request" }),
    });
    if (r.ok) setSuccess("Affiliation ended.");
    else setError(failureMessage(r));
  };
  const addCredential = async () => {
    if (!practitionerRef.trim()) return;
    resetMsg();
    const r = await fetchApi(`/health-providers/practitioners/${encodeURIComponent(practitionerRef.trim())}/credentials`, {
      method: "POST",
      body: JSON.stringify({ credential_type: "LICENCE", issued_at: new Date().toISOString() }),
    });
    if (r.ok) {
      const d = r.data as { id?: string };
      if (d?.id) setCredentialId(d.id);
      setSuccess("Credential added.");
    } else setError(failureMessage(r));
  };
  const renewCredential = async () => {
    if (!credentialId.trim()) return;
    resetMsg();
    const r = await fetchApi(`/health-providers/credentials/${encodeURIComponent(credentialId.trim())}/renew`, {
      method: "POST",
      body: JSON.stringify({ renewed_at: new Date().toISOString() }),
    });
    if (r.ok) setSuccess("Credential renewed.");
    else setError(failureMessage(r));
  };
  const expireCredential = async () => {
    if (!credentialId.trim()) return;
    resetMsg();
    const r = await fetchApi(`/health-providers/credentials/${encodeURIComponent(credentialId.trim())}/expire`, {
      method: "POST",
      body: JSON.stringify({ reason: "expired" }),
    });
    if (r.ok) setSuccess("Credential expired.");
    else setError(failureMessage(r));
  };

  return (
    <>
      <PageHeader
        title="Provider operations (simulation)"
        description="Onboarding, affiliations and credential lifecycle. Invented data only."
      />
      {error && <ErrorBanner message={error} />}
      {success && <Callout title="Done" tone="ok">{success}</Callout>}
      <Panel title="Context">
        <Field id="pr" label="Provider ref">
          <input id="pr" value={providerRef} onChange={(e) => setProviderRef(e.target.value)} />
        </Field>
        <Field id="pc" label="Practitioner ref">
          <input id="pc" value={practitionerRef} onChange={(e) => setPractitionerRef(e.target.value)} />
        </Field>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button onClick={createAffiliation} disabled={!providerRef.trim() || !practitionerRef.trim()}>
            Create affiliation
          </Button>
          <Button onClick={addCredential} disabled={!practitionerRef.trim()}>
            Add credential
          </Button>
        </div>
      </Panel>
      <Panel title="Affiliation lifecycle">
        <Field id="aid" label="Affiliation id">
          <input id="aid" value={affiliationId} onChange={(e) => setAffiliationId(e.target.value)} />
        </Field>
        <Button onClick={endAffiliation} disabled={!affiliationId.trim()}>
          End affiliation
        </Button>
      </Panel>
      <Panel title="Credential lifecycle">
        <Field id="crid" label="Credential id">
          <input id="crid" value={credentialId} onChange={(e) => setCredentialId(e.target.value)} />
        </Field>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button onClick={renewCredential} disabled={!credentialId.trim()}>
            Renew
          </Button>
          <Button variant="danger" onClick={expireCredential} disabled={!credentialId.trim()}>
            Expire
          </Button>
        </div>
      </Panel>
      <LoadGate state={state} label={copy.workbench.states.loading}>
        <Panel title="Note">
          <p>Provider directory and lifecycle endpoints are on health-provider-service. Use the provider directory page for read-only listing.</p>
        </Panel>
      </LoadGate>
    </>
  );
}