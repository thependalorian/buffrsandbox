"use client";

import { failureMessage, LoadGate, type LoadState } from "../../../../components/domain";
import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../../lib/api";
import { copy } from "../../../../lib/copy";
import { Button, Callout, DataTable, ErrorBanner, Field, PageHeader, Panel } from "../../../../components/ui";

type Row = Record<string, unknown>;

export default function HealthClaimFraudPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [state, setState] = useState<LoadState>("loading");
  const [rows, setRows] = useState<Row[]>([]);
  const [claimRef, setClaimRef] = useState("");
  const [amount, setAmount] = useState("");
  const [policyStart, setPolicyStart] = useState("");
  const [priorClaims, setPriorClaims] = useState("");
  const [hasDocs, setHasDocs] = useState("true");

  const resetMsg = () => {
    setError(null);
    setSuccess(null);
  };

  const load = useCallback(async () => {
    setState("loading");
    setError(null);
    try {
      const r = await fetchApi("/financial-intelligence/claim-fraud-assessments");
      if (r.ok) setRows(((r.data as { assessments?: Row[] })?.assessments) || []);
      setState("ready");
    } catch {
      setError("Claim fraud service failed to load.");
      setState("failed");
    }
  }, [fetchApi]);

  useEffect(() => {
    void load();
  }, [load]);

  const assess = async () => {
    resetMsg();
    const r = await fetchApi("/financial-intelligence/claim-fraud-assessments", {
      method: "POST",
      body: JSON.stringify({
        claim_ref: claimRef,
        claimed_amount: Number(amount) || 0,
        currency_code: "NAD",
        policy_start_date: policyStart || undefined,
        prior_claims_count: Number(priorClaims) || 0,
        has_documents: hasDocs === "true",
      }),
    });
    if (r.ok) {
      const d = r.data as { risk_level_code?: unknown; risk_score?: unknown };
      setSuccess(`Assessed: risk ${String(d.risk_level_code ?? "")} (score ${String(d.risk_score ?? "")}).`);
      void load();
    } else setError(failureMessage(r));
  };

  return (
    <>
      <PageHeader title="Claim fraud detection simulation" description="Synthetic claim fraud risk scoring. Invented data only." />
      {error && <ErrorBanner message={error} />}
      {success && <Callout title="Done" tone="ok">{success}</Callout>}
      <Panel title="Assess a claim">
        <Field id="cr" label="Claim reference">
          <input id="cr" value={claimRef} onChange={(e) => setClaimRef(e.target.value)} />
        </Field>
        <Field id="am" label="Claimed amount">
          <input id="am" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </Field>
        <Field id="ps" label="Policy start date (YYYY-MM-DD)">
          <input id="ps" value={policyStart} onChange={(e) => setPolicyStart(e.target.value)} />
        </Field>
        <Field id="pc" label="Prior claims count">
          <input id="pc" value={priorClaims} onChange={(e) => setPriorClaims(e.target.value)} />
        </Field>
        <Field id="hd" label="Has supporting documents (true/false)">
          <input id="hd" value={hasDocs} onChange={(e) => setHasDocs(e.target.value)} />
        </Field>
        <Button onClick={assess} disabled={!claimRef.trim()}>
          Assess claim
        </Button>
      </Panel>
      <LoadGate state={state} label={copy.workbench.states.loading}>
        <Panel title="Assessments">
          <DataTable
            caption="Claim fraud assessments"
            columns={["claim ref", "risk level", "score", "status", "indicators"]}
            rows={rows.map((r) => [
              String(r.claim_ref ?? ""),
              String(r.risk_level_code ?? ""),
              String(r.risk_score ?? ""),
              String(r.status ?? ""),
              Array.isArray(r.indicators) ? (r.indicators as string[]).join(", ") : String(r.indicators ?? ""),
            ])}
          />
        </Panel>
      </LoadGate>
    </>
  );
}
