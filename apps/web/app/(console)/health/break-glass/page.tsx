"use client";

import { failureMessage, LoadGate, type LoadState } from "../../../../components/domain";
import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../../lib/api";
import { copy } from "../../../../lib/copy";
import { Button, DataTable, ErrorBanner, Field, PageHeader, Panel } from "../../../../components/ui";

type Bg = { id?: string; patient_ref?: string; reason?: string; status_code?: string; requested_at?: string };

export default function HealthBreakGlassPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<Bg[]>([]);
  const [patientRef, setPatientRef] = useState("");
  const [reason, setReason] = useState("");
  const [state, setState] = useState<LoadState>("loading");

  const load = useCallback(async () => {
    setState("loading");
    setError(null);
    const r = await fetchApi("/health/break-glass");
    if (!r.ok) {
      // endpoint may not list; keep empty
      setItems([]);
      setState("ready");
      return;
    }
    const data = r.data as { events?: Bg[] };
    setItems(Array.isArray(data?.events) ? data.events : []);
    setState("ready");
  }, [fetchApi]);

  useEffect(() => {
    void load();
  }, [load]);

  const request = async () => {
    if (!patientRef.trim() || !reason.trim()) return;
    const r = await fetchApi("/health/break-glass", {
      method: "POST",
      body: JSON.stringify({ patient_ref: patientRef.trim(), reason: reason.trim() }),
    });
    if (!r.ok) setError(failureMessage(r));
    setPatientRef("");
    setReason("");
    void load();
  };

  return (
    <>
      <PageHeader title="Break-glass console (simulation)" description="Synthetic break-glass events. Immutable event log. Retrospective review required." />
      {error && <ErrorBanner message={error} />}
      <Panel title="Request break-glass access">
        <Field id="pr" label="Patient ref">
          <input id="pr" value={patientRef} onChange={(e) => setPatientRef(e.target.value)} />
        </Field>
        <Field id="rs" label="Reason">
          <input id="rs" value={reason} onChange={(e) => setReason(e.target.value)} />
        </Field>
        <Button onClick={request}>Request</Button>
      </Panel>
      <LoadGate state={state} label={copy.workbench.states.loading}>
        <Panel title="Break-glass events">
          <DataTable
            caption="Break-glass events"
            columns={["ID", "Patient", "Reason", "Status", "Requested"]}
            rows={items.map((b) => [b.id || "—", b.patient_ref || "—", b.reason || "—", b.status_code || "—", b.requested_at || "—"])}
          />
        </Panel>
      </LoadGate>
    </>
  );
}
