"use client";

import { failureMessage, LoadGate, type LoadState } from "../../../../components/domain";
import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../../lib/api";
import { copy } from "../../../../lib/copy";
import { Button, CodeBlock, DataTable, ErrorBanner, Field, PageHeader, Panel } from "../../../../components/ui";

type FhirRes = { id?: string; resource_type?: string; resource_id?: string };

export default function HealthFhirPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [resources, setResources] = useState<FhirRes[]>([]);
  const [meta, setMeta] = useState<unknown>(null);
  const [profiles, setProfiles] = useState<unknown[]>([]);
  const [validateInput, setValidateInput] = useState("");
  const [validateResult, setValidateResult] = useState<unknown>(null);
  const [readId, setReadId] = useState("");
  const [readResult, setReadResult] = useState<unknown>(null);
  const [versionId, setVersionId] = useState("");
  const [versionInput, setVersionInput] = useState("");
  const [versionResult, setVersionResult] = useState<unknown>(null);
  const [searchType, setSearchType] = useState("");
  const [searchResult, setSearchResult] = useState<unknown>(null);
  const [bundleInput, setBundleInput] = useState("");
  const [bundleResult, setBundleResult] = useState<unknown>(null);
  const [state, setState] = useState<LoadState>("loading");

  const load = useCallback(async () => {
    setState("loading");
    setError(null);
    const [m, r, p] = await Promise.all([
      fetchApi("/health/fhir/metadata"),
      fetchApi("/health/fhir/resources"),
      fetchApi("/health/fhir/profiles"),
    ]);
    if (m.ok) setMeta(m.data);
    if (r.ok) {
      const d = r.data as { resources?: FhirRes[] };
      setResources(Array.isArray(d?.resources) ? d.resources : []);
    }
    if (p.ok) {
      const d = p.data as { profiles?: unknown[] };
      setProfiles(Array.isArray(d?.profiles) ? d.profiles : []);
    }
    setState("ready");
  }, [fetchApi]);

  useEffect(() => {
    void load();
  }, [load]);

  const validate = async () => {
    setError(null);
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(validateInput);
    } catch {
      parsed = { raw: validateInput };
    }
    const r = await fetchApi("/health/fhir/validate", { method: "POST", body: JSON.stringify(parsed) });
    setValidateResult(r.ok ? r.data : { error: failureMessage(r) });
  };
  const readResource = async () => {
    if (!readId.trim()) return;
    setError(null);
    const r = await fetchApi(`/health/fhir/resources/${encodeURIComponent(readId.trim())}`);
    setReadResult(r.ok ? r.data : { error: failureMessage(r) });
  };
  const versionResource = async () => {
    if (!versionId.trim()) return;
    setError(null);
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(versionInput);
    } catch {
      parsed = { raw: versionInput };
    }
    const r = await fetchApi(`/health/fhir/resources/${encodeURIComponent(versionId.trim())}/version`, {
      method: "POST",
      body: JSON.stringify(parsed),
    });
    setVersionResult(r.ok ? r.data : { error: failureMessage(r) });
  };
  const search = async () => {
    setError(null);
    const qs = searchType.trim() ? `?resource_type=${encodeURIComponent(searchType.trim())}` : "";
    const r = await fetchApi(`/health/fhir/resources${qs}`);
    setSearchResult(r.ok ? r.data : { error: failureMessage(r) });
  };
  const createBundle = async () => {
    setError(null);
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(bundleInput);
    } catch {
      parsed = { entries: [] };
    }
    const r = await fetchApi("/health/fhir/bundle", { method: "POST", body: JSON.stringify(parsed) });
    setBundleResult(r.ok ? r.data : { error: failureMessage(r) });
  };

  return (
    <>
      <PageHeader
        title="FHIR R4 explorer (simulation)"
        description="Synthetic FHIR resources. Provisional Buffr simulation profile; not NAMIF-conformant."
        actions={
          <div className="page-header-actions">
            <Button variant="ghost" onClick={load}>
              Refresh
            </Button>
          </div>
        }
      />
      {error && <ErrorBanner message={error} />}
      <LoadGate state={state} label={copy.workbench.states.loading}>
        <Panel title="CapabilityStatement">
          <CodeBlock value={meta} />
        </Panel>
        <Panel title="Profiles">
          <DataTable
            caption="FHIR profiles"
            columns={["Result"]}
            rows={profiles.map((p) => [JSON.stringify(p)])}
          />
        </Panel>
        <Panel title="Resources">
          <DataTable
            caption="FHIR resources"
            columns={["ID", "Type", "Resource ID"]}
            rows={resources.map((r) => [r.id || "—", r.resource_type || "—", r.resource_id || "—"])}
          />
        </Panel>
        <Panel title="Read resource by id">
          <Field id="rid" label="Resource id">
            <input id="rid" value={readId} onChange={(e) => setReadId(e.target.value)} />
          </Field>
          <Button onClick={readResource} disabled={!readId.trim()}>
            Read
          </Button>
          {readResult ? <CodeBlock value={readResult} /> : null}
        </Panel>
        <Panel title="Version resource">
          <Field id="vid" label="Resource id">
            <input id="vid" value={versionId} onChange={(e) => setVersionId(e.target.value)} />
          </Field>
          <Field id="vbody" label="Resource JSON">
            <textarea id="vbody" value={versionInput} onChange={(e) => setVersionInput(e.target.value)} rows={4} style={{ width: "100%" }} />
          </Field>
          <Button onClick={versionResource} disabled={!versionId.trim()}>
            Version
          </Button>
          {versionResult ? <CodeBlock value={versionResult} /> : null}
        </Panel>
        <Panel title="Search resources">
          <Field id="stype" label="Resource type">
            <input id="stype" value={searchType} onChange={(e) => setSearchType(e.target.value)} />
          </Field>
          <Button onClick={search}>Search</Button>
          {searchResult ? <CodeBlock value={searchResult} /> : null}
        </Panel>
        <Panel title="Create bundle">
          <Field id="bbody" label="Bundle JSON">
            <textarea id="bbody" value={bundleInput} onChange={(e) => setBundleInput(e.target.value)} rows={6} style={{ width: "100%" }} />
          </Field>
          <Button onClick={createBundle}>Create bundle</Button>
          {bundleResult ? <CodeBlock value={bundleResult} /> : null}
        </Panel>
        <Panel title="Validate resource">
          <Field id="v" label="Resource JSON">
            <textarea id="v" value={validateInput} onChange={(e) => setValidateInput(e.target.value)} rows={6} style={{ width: "100%" }} />
          </Field>
          <Button onClick={validate}>Validate</Button>
          {validateResult ? <CodeBlock value={validateResult} /> : null}
        </Panel>
      </LoadGate>
    </>
  );
}