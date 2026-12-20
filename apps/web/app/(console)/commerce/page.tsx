"use client";

import { failureMessage, LoadGate, type LoadState } from "../../../components/domain";
import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import { Button, Callout, DataTable, ErrorBanner, Field, PageHeader, Panel } from "../../../components/ui";

type Row = Record<string, unknown>;

export default function CommercePage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [state, setState] = useState<LoadState>("loading");
  const [merchants, setMerchants] = useState<Row[]>([]);
  const [orders, setOrders] = useState<Row[]>([]);
  const [mRef, setMRef] = useState("");
  const [mName, setMName] = useState("");
  const [oRef, setORef] = useState("");
  const [oMerchant, setOMerchant] = useState("");
  const [oCustomer, setOCustomer] = useState("");

  const resetMsg = () => { setError(null); setSuccess(null); };

  const load = useCallback(async () => {
    setState("loading");
    setError(null);
    try {
      const m = await fetchApi("/commerce/merchants");
      if (m.ok) setMerchants(((m.data as { merchants?: Row[] })?.merchants) || []);
      const o = await fetchApi("/commerce/orders");
      if (o.ok) setOrders(((o.data as { orders?: Row[] })?.orders) || []);
      setState("ready");
    } catch {
      setError("Commerce service failed to load.");
      setState("failed");
    }
  }, [fetchApi]);

  useEffect(() => { void load(); }, [load]);

  const createMerchant = async () => {
    resetMsg();
    const r = await fetchApi("/commerce/merchants", { method: "POST", body: JSON.stringify({ merchant_ref: mRef, name: mName, merchant_type_code: "RETAIL" }) });
    if (r.ok) { const d = r.data as { merchant_ref?: unknown }; setSuccess(`Merchant created: ${String(d.merchant_ref ?? "")}`); void load(); }
    else setError(failureMessage(r));
  };

  const createOrder = async () => {
    resetMsg();
    const r = await fetchApi("/commerce/orders", { method: "POST", body: JSON.stringify({ order_ref: oRef, merchant_id: oMerchant || undefined, customer_ref: oCustomer || undefined, currency_code: "NAD" }) });
    if (r.ok) { const d = r.data as { order_ref?: unknown }; setSuccess(`Order created: ${String(d.order_ref ?? "")}`); void load(); }
    else setError(failureMessage(r));
  };

  return (
    <>
      <PageHeader title="Commerce simulation" description="Synthetic merchant, order and fulfilment simulation. Invented data only." />
      {error && <ErrorBanner message={error} />}
      {success && <Callout title="Done" tone="ok">{success}</Callout>}
      <Panel title="Create merchant">
        <Field id="mr" label="Merchant reference"><input id="mr" value={mRef} onChange={(e) => setMRef(e.target.value)} /></Field>
        <Field id="mn" label="Merchant name"><input id="mn" value={mName} onChange={(e) => setMName(e.target.value)} /></Field>
        <Button onClick={createMerchant} disabled={!mRef.trim() || !mName.trim()}>Create merchant</Button>
      </Panel>
      <Panel title="Create order">
        <Field id="or" label="Order reference"><input id="or" value={oRef} onChange={(e) => setORef(e.target.value)} /></Field>
        <Field id="om" label="Merchant id (optional)"><input id="om" value={oMerchant} onChange={(e) => setOMerchant(e.target.value)} /></Field>
        <Field id="oc" label="Customer reference (optional)"><input id="oc" value={oCustomer} onChange={(e) => setOCustomer(e.target.value)} /></Field>
        <Button onClick={createOrder} disabled={!oRef.trim()}>Create order</Button>
      </Panel>
      <LoadGate state={state} label={copy.workbench.states.loading}>
        <Panel title="Merchants">
          <DataTable caption="Merchants" columns={["ref", "name", "type", "status"]} rows={merchants.map((r) => [String(r.merchant_ref ?? ""), String(r.name ?? ""), String(r.merchant_type_code ?? ""), String(r.status ?? "")])} />
        </Panel>
        <Panel title="Orders">
          <DataTable caption="Orders" columns={["ref", "merchant", "total", "currency", "status"]} rows={orders.map((r) => [String(r.order_ref ?? ""), String(r.merchant_id ?? ""), String(r.total_amount ?? ""), String(r.currency_code ?? ""), String(r.status ?? "")])} />
        </Panel>
      </LoadGate>
    </>
  );
}
