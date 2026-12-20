"use client";

import { failureMessage, LoadGate, type LoadState } from "../../../components/domain";
import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import { Button, Callout, DataTable, ErrorBanner, Field, PageHeader, Panel } from "../../../components/ui";

type Row = Record<string, unknown>;

export default function LicensingPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [state, setState] = useState<LoadState>("loading");
  const [licences, setLicences] = useState<Row[]>([]);
  const [ref, setRef] = useState("");
  const [name, setName] = useState("");

  const resetMsg = () => { setError(null); setSuccess(null); };
  const load = useCallback(async () => {
    setState("loading"); setError(null);
    try {
      const r = await fetchApi("/licensing/licences");
      if (r.ok) setLicences(((r.data as { licences?: Row[] })?.licences) || []);
      setState("ready");
    } catch { setError("Licensing service failed to load."); setState("failed"); }
  }, [fetchApi]);
  useEffect(() => { void load(); }, [load]);

  const create = async () => {
    resetMsg();
    const r = await fetchApi("/licensing/licences", { method: "POST", body: JSON.stringify({ licence_ref: ref, operator_name: name, licence_type: "POSTAL_COURIER" }) });
    if (r.ok) { const d = r.data as { licence_ref?: unknown }; setSuccess(`Licence created: ${String(d.licence_ref ?? "")}`); void load(); }
    else setError(failureMessage(r));
  };

  return (
    <>
      <PageHeader title="Licensing simulation" description="Synthetic CRAN-style postal and courier licences. Invented data only." />
      {error && <ErrorBanner message={error} />}
      {success && <Callout title="Done" tone="ok">{success}</Callout>}
      <Panel title="Create licence">
        <Field id="lr" label="Licence reference"><input id="lr" value={ref} onChange={(e) => setRef(e.target.value)} /></Field>
        <Field id="ln" label="Operator name"><input id="ln" value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Button onClick={create} disabled={!ref.trim() || !name.trim()}>Create licence</Button>
      </Panel>
      <LoadGate state={state} label={copy.workbench.states.loading}>
        <Panel title="Licences">
          <DataTable caption="Licences" columns={["ref", "operator", "type", "status"]} rows={licences.map((r) => [String(r.licence_ref ?? ""), String(r.operator_name ?? ""), String(r.licence_type ?? ""), String(r.status ?? "")])} />
        </Panel>
      </LoadGate>
    </>
  );
}
