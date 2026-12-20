"use client";

import { failureMessage, LoadGate, type LoadState } from "../../../../components/domain";
import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../../lib/api";
import { copy } from "../../../../lib/copy";
import { Button, Callout, CodeBlock, DataTable, ErrorBanner, Field, PageHeader, Panel } from "../../../../components/ui";

type Cs = { id?: string; name?: string; code?: string };

export default function HealthTerminologyPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [systems, setSystems] = useState<Cs[]>([]);
  const [concepts, setConcepts] = useState<unknown[]>([]);
  const [valueSets, setValueSets] = useState<unknown[]>([]);
  const [conceptMaps, setConceptMaps] = useState<unknown[]>([]);
  const [code, setCode] = useState("");
  const [expandId, setExpandId] = useState("");
  const [expandResult, setExpandResult] = useState<unknown>(null);
  const [mapId, setMapId] = useState("");
  const [mapEntryInput, setMapEntryInput] = useState("");
  const [mapResult, setMapResult] = useState<unknown>(null);
  const [newCsName, setNewCsName] = useState("");
  const [newCsCode, setNewCsCode] = useState("");
  const [newVsName, setNewVsName] = useState("");
  const [newCmName, setNewCmName] = useState("");
  const [state, setState] = useState<LoadState>("loading");

  const load = useCallback(async () => {
    setState("loading");
    setError(null);
    const [cs, vs, cm] = await Promise.all([
      fetchApi("/health/terminology/code-systems"),
      fetchApi("/health/terminology/value-sets"),
      fetchApi("/health/terminology/concept-maps"),
    ]);
    if (cs.ok) {
      const d = cs.data as { code_systems?: Cs[] };
      setSystems(Array.isArray(d?.code_systems) ? d.code_systems : []);
    }
    if (vs.ok) {
      const d = vs.data as { value_sets?: unknown[] };
      setValueSets(Array.isArray(d?.value_sets) ? d.value_sets : []);
    }
    if (cm.ok) {
      const d = cm.data as { concept_maps?: unknown[] };
      setConceptMaps(Array.isArray(d?.concept_maps) ? d.concept_maps : []);
    }
    setState("ready");
  }, [fetchApi]);

  useEffect(() => {
    void load();
  }, [load]);

  const lookup = async () => {
    setError(null);
    const r = await fetchApi(`/health/terminology/concepts?code=${encodeURIComponent(code)}`);
    if (r.ok) {
      const d = r.data as { concepts?: unknown[] };
      setConcepts(Array.isArray(d?.concepts) ? d.concepts : []);
    } else setError(failureMessage(r));
  };
  const createCodeSystemVersion = async () => {
    if (!newCsName.trim() || !newCsCode.trim()) return;
    setError(null);
    const r = await fetchApi(`/health/terminology/code-systems/${encodeURIComponent(newCsCode.trim())}/versions`, {
      method: "POST",
      body: JSON.stringify({ name: newCsName.trim() }),
    });
    if (r.ok) setSuccess("Code system version created.");
    else setError(failureMessage(r));
  };
  const createValueSet = async () => {
    if (!newVsName.trim()) return;
    setError(null);
    const r = await fetchApi("/health/terminology/value-sets", {
      method: "POST",
      body: JSON.stringify({ name: newVsName.trim() }),
    });
    if (r.ok) {
      setSuccess("Value set created.");
      void load();
    } else setError(failureMessage(r));
  };
  const expandValueSet = async () => {
    if (!expandId.trim()) return;
    setError(null);
    const r = await fetchApi(`/health/terminology/value-sets/${encodeURIComponent(expandId.trim())}/expand`, {
      method: "POST",
      body: JSON.stringify({}),
    });
    setExpandResult(r.ok ? r.data : { error: failureMessage(r) });
  };
  const createConceptMap = async () => {
    if (!newCmName.trim()) return;
    setError(null);
    const r = await fetchApi("/health/terminology/concept-maps", {
      method: "POST",
      body: JSON.stringify({ name: newCmName.trim() }),
    });
    if (r.ok) {
      setSuccess("Concept map created.");
      void load();
    } else setError(failureMessage(r));
  };
  const addConceptMapEntry = async () => {
    if (!mapId.trim()) return;
    setError(null);
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(mapEntryInput);
    } catch {
      parsed = {};
    }
    const r = await fetchApi(`/health/terminology/concept-maps/${encodeURIComponent(mapId.trim())}/entries`, {
      method: "POST",
      body: JSON.stringify(parsed),
    });
    setMapResult(r.ok ? r.data : { error: failureMessage(r) });
  };

  return (
    <>
      <PageHeader
        title="Terminology browser (simulation)"
        description="ICD-10/ICD-11 and LOINC code systems. SNOMED CT unavailable."
        actions={
          <div className="page-header-actions">
            <Button variant="ghost" onClick={load}>
              Refresh
            </Button>
          </div>
        }
      />
      {error && <ErrorBanner message={error} />}
      {success && <Callout title="Done" tone="ok">{success}</Callout>}
      <LoadGate state={state} label={copy.workbench.states.loading}>
        <Panel title="Code systems">
          <DataTable caption="Code systems" columns={["ID", "Name", "Code"]} rows={systems.map((s) => [s.id || "—", s.name || "—", s.code || "—"])} />
        </Panel>
        <Panel title="Concept lookup">
          <Field id="code" label="Code">
            <input id="code" value={code} onChange={(e) => setCode(e.target.value)} />
          </Field>
          <Button onClick={lookup}>Lookup</Button>
          <DataTable caption="Concepts" columns={["Result"]} rows={concepts.map((c) => [JSON.stringify(c)])} />
        </Panel>
        <Panel title="Value sets">
          <DataTable caption="Value sets" columns={["Result"]} rows={valueSets.map((v) => [JSON.stringify(v)])} />
          <Field id="vsname" label="New value set name">
            <input id="vsname" value={newVsName} onChange={(e) => setNewVsName(e.target.value)} />
          </Field>
          <Button onClick={createValueSet} disabled={!newVsName.trim()}>
            Create value set
          </Button>
        </Panel>
        <Panel title="Expand value set">
          <Field id="eid" label="Value set id">
            <input id="eid" value={expandId} onChange={(e) => setExpandId(e.target.value)} />
          </Field>
          <Button onClick={expandValueSet} disabled={!expandId.trim()}>
            Expand
          </Button>
          {expandResult ? <CodeBlock value={expandResult} /> : null}
        </Panel>
        <Panel title="Concept maps">
          <DataTable caption="Concept maps" columns={["Result"]} rows={conceptMaps.map((c) => [JSON.stringify(c)])} />
          <Field id="cmname" label="New concept map name">
            <input id="cmname" value={newCmName} onChange={(e) => setNewCmName(e.target.value)} />
          </Field>
          <Button onClick={createConceptMap} disabled={!newCmName.trim()}>
            Create concept map
          </Button>
        </Panel>
        <Panel title="Add concept map entry">
          <Field id="mid" label="Concept map id">
            <input id="mid" value={mapId} onChange={(e) => setMapId(e.target.value)} />
          </Field>
          <Field id="mentry" label="Entry JSON">
            <textarea id="mentry" value={mapEntryInput} onChange={(e) => setMapEntryInput(e.target.value)} rows={4} style={{ width: "100%" }} />
          </Field>
          <Button onClick={addConceptMapEntry} disabled={!mapId.trim()}>
            Add entry
          </Button>
          {mapResult ? <CodeBlock value={mapResult} /> : null}
        </Panel>
        <Panel title="Code system version">
          <Field id="csname" label="Version name">
            <input id="csname" value={newCsName} onChange={(e) => setNewCsName(e.target.value)} />
          </Field>
          <Field id="cscode" label="Code system code">
            <input id="cscode" value={newCsCode} onChange={(e) => setNewCsCode(e.target.value)} />
          </Field>
          <Button onClick={createCodeSystemVersion} disabled={!newCsName.trim() || !newCsCode.trim()}>
            Create version
          </Button>
        </Panel>
      </LoadGate>
    </>
  );
}