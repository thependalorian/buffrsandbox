"use client";

import { failureMessage, LoadGate, type LoadState } from "../../../../components/domain";
import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../../lib/api";
import { copy } from "../../../../lib/copy";
import {
  Button,
  DataTable,
  ErrorBanner,
  Field,
  KpiGrid,
  PageHeader,
  Panel,
  StatusBadge,
} from "../../../../components/ui";

type Patient = {
  id?: string;
  patient_ref?: string;
  given_name?: string;
  family_name?: string;
  birth_date?: string;
  sex_code?: string;
};

export default function HealthPatientsPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<Patient[]>([]);
  const [state, setState] = useState<LoadState>("loading");
  const [nameFilter, setNameFilter] = useState("");
  const [refFilter, setRefFilter] = useState("");

  const load = useCallback(async () => {
    setState("loading");
    setError(null);
    const params = new URLSearchParams();
    if (nameFilter.trim()) params.set("name", nameFilter.trim());
    if (refFilter.trim()) params.set("ref", refFilter.trim());
    const qs = params.toString();
    const r = await fetchApi(`/health/patients${qs ? `?${qs}` : ""}`);
    if (!r.ok) {
      setError(failureMessage(r));
      setItems([]);
      setState("failed");
      return;
    }
    const data = r.data as { patients?: Patient[] };
    setItems(Array.isArray(data?.patients) ? data.patients : []);
    setState("ready");
  }, [fetchApi, nameFilter, refFilter]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      <PageHeader
        title="Synthetic patient index"
        description="Invented patients for rehearsing health information access. No real person."
        actions={
          <div className="page-header-actions">
            <Button variant="ghost" onClick={load}>
              Refresh
            </Button>
          </div>
        }
      />
      {error ? <ErrorBanner message={error} /> : null}
      <Panel title="Filters" description="Search the synthetic patient index">
        <Field id="name" label="Name contains">
          <input id="name" value={nameFilter} onChange={(e) => setNameFilter(e.target.value)} />
        </Field>
        <Field id="ref" label="Patient ref">
          <input id="ref" value={refFilter} onChange={(e) => setRefFilter(e.target.value)} />
        </Field>
        <Button onClick={load}>Apply</Button>
      </Panel>
      <LoadGate state={state} label={copy.workbench.states.loading}>
        <KpiGrid items={[{ label: "Synthetic patients", value: items.length }]} />
      </LoadGate>
      <LoadGate state={state} label={copy.workbench.states.loading}>
        <DataTable
          caption="Synthetic patients"
          columns={["Ref", "Given name", "Family name", "Birth date", "Sex"]}
          rows={items.map((p) => [
            p.patient_ref || "—",
            p.given_name || "—",
            p.family_name || "—",
            p.birth_date || "—",
            p.sex_code || "—",
          ])}
        />
      </LoadGate>
    </>
  );
}