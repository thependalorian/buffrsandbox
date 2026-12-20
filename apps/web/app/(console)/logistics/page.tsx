"use client";

import { failureMessage, LoadGate, type LoadState } from "../../../components/domain";
import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import { Button, Callout, DataTable, ErrorBanner, Field, PageHeader, Panel } from "../../../components/ui";

type Row = Record<string, unknown>;

export default function LogisticsPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [state, setState] = useState<LoadState>("loading");
  const [shipments, setShipments] = useState<Row[]>([]);
  const [sRef, setSRef] = useState("");
  const [origin, setOrigin] = useState("");
  const [dest, setDest] = useState("");

  const resetMsg = () => { setError(null); setSuccess(null); };
  const load = useCallback(async () => {
    setState("loading"); setError(null);
    try {
      const r = await fetchApi("/logistics/shipments");
      if (r.ok) setShipments(((r.data as { shipments?: Row[] })?.shipments) || []);
      setState("ready");
    } catch { setError("Logistics service failed to load."); setState("failed"); }
  }, [fetchApi]);
  useEffect(() => { void load(); }, [load]);

  const create = async () => {
    resetMsg();
    const r = await fetchApi("/logistics/shipments", { method: "POST", body: JSON.stringify({ shipment_ref: sRef, origin_region: origin || undefined, destination_region: dest || undefined, currency_code: "NAD" }) });
    if (r.ok) { const d = r.data as { shipment_ref?: unknown }; setSuccess(`Shipment created: ${String(d.shipment_ref ?? "")}`); void load(); }
    else setError(failureMessage(r));
  };

  return (
    <>
      <PageHeader title="Logistics simulation" description="Synthetic warehouses, inventory, shipments, deliveries and returns. Invented data only." />
      {error && <ErrorBanner message={error} />}
      {success && <Callout title="Done" tone="ok">{success}</Callout>}
      <Panel title="Create shipment">
        <Field id="sr" label="Shipment reference"><input id="sr" value={sRef} onChange={(e) => setSRef(e.target.value)} /></Field>
        <Field id="so" label="Origin region"><input id="so" value={origin} onChange={(e) => setOrigin(e.target.value)} /></Field>
        <Field id="sd" label="Destination region"><input id="sd" value={dest} onChange={(e) => setDest(e.target.value)} /></Field>
        <Button onClick={create} disabled={!sRef.trim()}>Create shipment</Button>
      </Panel>
      <LoadGate state={state} label={copy.workbench.states.loading}>
        <Panel title="Shipments">
          <DataTable caption="Shipments" columns={["ref", "origin", "destination", "status"]} rows={shipments.map((r) => [String(r.shipment_ref ?? ""), String(r.origin_region ?? ""), String(r.destination_region ?? ""), String(r.status ?? "")])} />
        </Panel>
      </LoadGate>
    </>
  );
}
