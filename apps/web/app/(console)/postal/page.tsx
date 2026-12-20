"use client";

import { failureMessage, LoadGate, type LoadState } from "../../../components/domain";
import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import { Button, Callout, DataTable, ErrorBanner, Field, PageHeader, Panel } from "../../../components/ui";

type Row = Record<string, unknown>;

export default function PostalNetworkPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [state, setState] = useState<LoadState>("loading");
  const [operators, setOperators] = useState<Row[]>([]);
  const [points, setPoints] = useState<Row[]>([]);
  const [hubs, setHubs] = useState<Row[]>([]);
  const [operatorRef, setOperatorRef] = useState("");
  const [operatorName, setOperatorName] = useState("");
  const [pointRef, setPointRef] = useState("");
  const [pointName, setPointName] = useState("");
  const [hubRef, setHubRef] = useState("");
  const [hubName, setHubName] = useState("");

  const resetMsg = () => {
    setError(null);
    setSuccess(null);
  };

  const load = useCallback(async () => {
    setState("loading");
    setError(null);
    try {
      const [o, p, h] = await Promise.all([
        fetchApi("/postal-network/postal-operators"),
        fetchApi("/postal-network/postal-service-points"),
        fetchApi("/postal-network/postal-hubs"),
      ]);
      if (o.ok) setOperators(((o.data as { operators?: Row[] })?.operators) || []);
      if (p.ok) setPoints(((p.data as { service_points?: Row[] })?.service_points) || []);
      if (h.ok) setHubs(((h.data as { hubs?: Row[] })?.hubs) || []);
      setState("ready");
    } catch {
      setError("Postal network service failed to load.");
      setState("failed");
    }
  }, [fetchApi]);

  useEffect(() => {
    void load();
  }, [load]);

  const createOperator = async () => {
    resetMsg();
    const r = await fetchApi("/postal-network/postal-operators", {
      method: "POST",
      body: JSON.stringify({ operator_ref: operatorRef, name: operatorName, operator_type_code: "DESIGNATED_POSTAL_OPERATOR" }),
    });
    if (r.ok) {
      setSuccess("Operator created.");
      void load();
    } else setError(failureMessage(r));
  };

  const createPoint = async () => {
    resetMsg();
    const r = await fetchApi("/postal-network/postal-service-points", {
      method: "POST",
      body: JSON.stringify({ point_ref: pointRef, name: pointName, point_type_code: "POST_OFFICE" }),
    });
    if (r.ok) {
      setSuccess("Service point created.");
      void load();
    } else setError(failureMessage(r));
  };

  const createHub = async () => {
    resetMsg();
    const r = await fetchApi("/postal-network/postal-hubs", {
      method: "POST",
      body: JSON.stringify({ hub_ref: hubRef, name: hubName, hub_type_code: "SORTING_CENTRE" }),
    });
    if (r.ok) {
      setSuccess("Hub created.");
      void load();
    } else setError(failureMessage(r));
  };

  return (
    <>
      <PageHeader title="Postal network simulation" description="Synthetic operators, service points and hubs. Invented data only. No live NamPost." />
      {error && <ErrorBanner message={error} />}
      {success && <Callout title="Done" tone="ok">{success}</Callout>}
      <Panel title="Create operator">
        <Field id="or" label="Operator ref">
          <input id="or" value={operatorRef} onChange={(e) => setOperatorRef(e.target.value)} />
        </Field>
        <Field id="on" label="Name">
          <input id="on" value={operatorName} onChange={(e) => setOperatorName(e.target.value)} />
        </Field>
        <Button onClick={createOperator} disabled={!operatorRef.trim() || !operatorName.trim()}>
          Create operator
        </Button>
      </Panel>
      <Panel title="Create service point">
        <Field id="pr" label="Point ref">
          <input id="pr" value={pointRef} onChange={(e) => setPointRef(e.target.value)} />
        </Field>
        <Field id="pn" label="Name">
          <input id="pn" value={pointName} onChange={(e) => setPointName(e.target.value)} />
        </Field>
        <Button onClick={createPoint} disabled={!pointRef.trim() || !pointName.trim()}>
          Create service point
        </Button>
      </Panel>
      <Panel title="Create hub">
        <Field id="hr" label="Hub ref">
          <input id="hr" value={hubRef} onChange={(e) => setHubRef(e.target.value)} />
        </Field>
        <Field id="hn" label="Name">
          <input id="hn" value={hubName} onChange={(e) => setHubName(e.target.value)} />
        </Field>
        <Button onClick={createHub} disabled={!hubRef.trim() || !hubName.trim()}>
          Create hub
        </Button>
      </Panel>
      <LoadGate state={state} label={copy.workbench.states.loading}>
        <Panel title="Operators">
          <DataTable caption="Operators" columns={["ref", "name", "type", "region", "status"]} rows={operators.map((o) => [String(o.operator_ref ?? ""), String(o.name ?? ""), String(o.operator_type_code ?? ""), String(o.region_code ?? ""), String(o.status ?? "")])} />
        </Panel>
        <Panel title="Service points">
          <DataTable caption="Service points" columns={["ref", "name", "type", "region", "status"]} rows={points.map((p) => [String(p.point_ref ?? ""), String(p.name ?? ""), String(p.point_type_code ?? ""), String(p.region_code ?? ""), String(p.status ?? "")])} />
        </Panel>
        <Panel title="Hubs">
          <DataTable caption="Hubs" columns={["ref", "name", "type", "region", "status"]} rows={hubs.map((h) => [String(h.hub_ref ?? ""), String(h.name ?? ""), String(h.hub_type_code ?? ""), String(h.region_code ?? ""), String(h.status ?? "")])} />
        </Panel>
      </LoadGate>
    </>
  );
}