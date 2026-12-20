"use client";

import { failureMessage, LoadGate, type LoadState } from "../../../../components/domain";
import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../../lib/api";
import { copy } from "../../../../lib/copy";
import { Button, Callout, DataTable, ErrorBanner, Field, PageHeader, Panel } from "../../../../components/ui";

type Row = Record<string, unknown>;

export default function HealthSevereIllnessPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [state, setState] = useState<LoadState>("loading");
  const [conditions, setConditions] = useState<Row[]>([]);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [filterCategory, setFilterCategory] = useState("");

  const resetMsg = () => {
    setError(null);
    setSuccess(null);
  };

  const load = useCallback(async () => {
    setState("loading");
    setError(null);
    try {
      const path = filterCategory.trim()
        ? `/health/severe-illness-conditions?category_code=${encodeURIComponent(filterCategory.trim().toUpperCase())}`
        : "/health/severe-illness-conditions";
      const r = await fetchApi(path);
      if (r.ok) setConditions(((r.data as { conditions?: Row[] })?.conditions) || []);
      setState("ready");
    } catch {
      setError("Severe illness service failed to load.");
      setState("failed");
    }
  }, [fetchApi, filterCategory]);

  useEffect(() => {
    void load();
  }, [load]);

  const create = async () => {
    resetMsg();
    const r = await fetchApi("/health/severe-illness-conditions", {
      method: "POST",
      body: JSON.stringify({ condition_code: code, name, category_code: category || "CANCER", severity_tier: "SEVERE" }),
    });
    if (r.ok) {
      setSuccess("Condition created.");
      void load();
    } else setError(failureMessage(r));
  };

  return (
    <>
      <PageHeader title="Severe illness conditions simulation" description="Synthetic severe illness definitions. Invented data only." />
      {error && <ErrorBanner message={error} />}
      {success && <Callout title="Done" tone="ok">{success}</Callout>}
      <Panel title="Create condition">
        <Field id="cc" label="Condition code">
          <input id="cc" value={code} onChange={(e) => setCode(e.target.value)} />
        </Field>
        <Field id="cn" label="Name">
          <input id="cn" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field id="cat" label="Category code">
          <input id="cat" value={category} onChange={(e) => setCategory(e.target.value)} />
        </Field>
        <Button onClick={create} disabled={!code.trim() || !name.trim()}>
          Create condition
        </Button>
      </Panel>
      <Panel title="Filter">
        <Field id="fc" label="Category code">
          <input id="fc" value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} />
        </Field>
        <Button variant="ghost" onClick={() => void load()}>
          Apply filter
        </Button>
      </Panel>
      <LoadGate state={state} label={copy.workbench.states.loading}>
        <Panel title="Conditions">
          <DataTable caption="Conditions" columns={["code", "name", "category", "tier", "status"]} rows={conditions.map((c) => [String(c.condition_code ?? ""), String(c.name ?? ""), String(c.category_code ?? ""), String(c.severity_tier ?? ""), String(c.status ?? "")])} />
        </Panel>
      </LoadGate>
    </>
  );
}