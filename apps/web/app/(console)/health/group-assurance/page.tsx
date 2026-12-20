"use client";

import { failureMessage, LoadGate, type LoadState } from "../../../../components/domain";
import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../../lib/api";
import { copy } from "../../../../lib/copy";
import { Button, Callout, DataTable, ErrorBanner, Field, PageHeader, Panel } from "../../../../components/ui";

type Row = Record<string, unknown>;

export default function HealthGroupAssurancePage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [state, setState] = useState<LoadState>("loading");
  const [schemes, setSchemes] = useState<Row[]>([]);
  const [schemeRef, setSchemeRef] = useState("");
  const [schemeName, setSchemeName] = useState("");
  const [schemeId, setSchemeId] = useState("");
  const [memberRef, setMemberRef] = useState("");

  const resetMsg = () => {
    setError(null);
    setSuccess(null);
  };

  const load = useCallback(async () => {
    setState("loading");
    setError(null);
    try {
      const r = await fetchApi("/health/group-assurance-schemes");
      if (r.ok) setSchemes(((r.data as { schemes?: Row[] })?.schemes) || []);
      setState("ready");
    } catch {
      setError("Group assurance service failed to load.");
      setState("failed");
    }
  }, [fetchApi]);

  useEffect(() => {
    void load();
  }, [load]);

  const createScheme = async () => {
    resetMsg();
    const r = await fetchApi("/health/group-assurance-schemes", {
      method: "POST",
      body: JSON.stringify({ scheme_ref: schemeRef, name: schemeName, group_type_code: "GROUP_LIFE", currency_code: "NAD" }),
    });
    if (r.ok) {
      const d = r.data as { id?: string };
      if (d?.id) setSchemeId(d.id);
      setSuccess("Scheme created.");
      void load();
    } else setError(failureMessage(r));
  };

  const addMember = async () => {
    if (!schemeId.trim() || !memberRef.trim()) return;
    resetMsg();
    const r = await fetchApi(`/health/group-assurance-schemes/${encodeURIComponent(schemeId.trim())}/members`, {
      method: "POST",
      body: JSON.stringify({ member_ref: memberRef, cover_amount: 100, currency_code: "NAD" }),
    });
    if (r.ok) setSuccess("Member enrolled.");
    else setError(failureMessage(r));
  };

  return (
    <>
      <PageHeader title="Group assurance simulation" description="Synthetic employer schemes and member enrolment. Invented data only." />
      {error && <ErrorBanner message={error} />}
      {success && <Callout title="Done" tone="ok">{success}</Callout>}
      <Panel title="Create scheme">
        <Field id="sr" label="Scheme ref">
          <input id="sr" value={schemeRef} onChange={(e) => setSchemeRef(e.target.value)} />
        </Field>
        <Field id="sn" label="Name">
          <input id="sn" value={schemeName} onChange={(e) => setSchemeName(e.target.value)} />
        </Field>
        <Button onClick={createScheme} disabled={!schemeRef.trim() || !schemeName.trim()}>
          Create scheme
        </Button>
      </Panel>
      <Panel title="Enrol member">
        <Field id="si" label="Scheme id">
          <input id="si" value={schemeId} onChange={(e) => setSchemeId(e.target.value)} />
        </Field>
        <Field id="mr" label="Member ref">
          <input id="mr" value={memberRef} onChange={(e) => setMemberRef(e.target.value)} />
        </Field>
        <Button onClick={addMember} disabled={!schemeId.trim() || !memberRef.trim()}>
          Enrol member
        </Button>
      </Panel>
      <LoadGate state={state} label={copy.workbench.states.loading}>
        <Panel title="Schemes">
          <DataTable caption="Schemes" columns={["ref", "name", "type", "employer", "status"]} rows={schemes.map((s) => [String(s.scheme_ref ?? ""), String(s.name ?? ""), String(s.group_type_code ?? ""), String(s.employer_ref ?? ""), String(s.status ?? "")])} />
        </Panel>
      </LoadGate>
    </>
  );
}