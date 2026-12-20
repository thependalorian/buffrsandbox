"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import { Button, DataTable, ErrorBanner, Field, LiveStatus, Panel, Skeleton, StatusBadge } from "../../../components/ui";

// bipa-simulator-service, reached through the gateway prefix /bipa. Invented companies only.

type Entity = { registration_number: string; name: string; entity_type_code: string; status: string; annual_return_status_code: string; in_good_standing: boolean };
type Check = { id: string; result: string; reasons: string[] };

const words = (code: string) => code.toLowerCase().replace(/_/g, " ");

export function CompanyRegistry() {
  const { fetchApi } = useApi();
  const t = copy.consoleStates.registry;
  const [name, setName] = useState("");
  const [entities, setEntities] = useState<Entity[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [number, setNumber] = useState("");
  const [claimed, setClaimed] = useState("");
  const [touched, setTouched] = useState(false);
  const [check, setCheck] = useState<Check | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (q: string) => {
    setState("loading");
    const r = await fetchApi(`/bipa/entities${q.trim() ? `?name=${encodeURIComponent(q.trim())}` : ""}`);
    if (!r.ok) return setState("failed");
    setEntities(((r.data as { entities?: Entity[] })?.entities) ?? []);
    setState("ready");
  }, [fetchApi]);

  useEffect(() => { void load(name); }, [name, load]);

  async function runCheck() {
    setTouched(true);
    setError(null);
    if (!number.trim() || !claimed.trim()) return;
    const r = await fetchApi("/bipa/checks", { method: "POST", body: JSON.stringify({ registration_number: number.trim(), claimed_name: claimed.trim() }) });
    if (!r.ok) return setError(r.error || copy.gatewayDown);
    setCheck(r.data as Check);
  }

  return (
    <>
      <Panel title={copy.registry.companyTitle} description={copy.registry.companyHelp}>
        <LiveStatus message={state === "loading" ? t.companyLoading : ""} />
        <Field id="cn" label={t.companySearchLabel}><input id="cn" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" /></Field>
        {state === "loading" ? <Skeleton /> : state === "failed" ? <ErrorBanner message={t.companyFailed} /> : (
          <DataTable
            caption={t.companyCaption}
            emptyTitle={t.companyEmpty}
            columns={["Registration number", "Name", "Type", "Status", "Annual return"]}
            rows={entities.map((e) => [e.registration_number, e.name, words(e.entity_type_code), <StatusBadge key={e.registration_number} status={e.status} />, words(e.annual_return_status_code)])}
          />
        )}
        <p className="muted">{copy.registry.companyFormatNote}</p>
      </Panel>
      <Panel title={copy.registry.companyCheckTitle} description={copy.registry.companyCheckHelp}>
        {error ? <ErrorBanner message={error} /> : null}
        <Field label={t.companyNumberLabel} id="cr" required error={touched && !number.trim() ? t.companyNumberRequired : undefined}><input id="cr" value={number} onChange={(e) => setNumber(e.target.value)} autoComplete="off" /></Field>
        <Field label={t.companyNameLabel} id="cc" required error={touched && !claimed.trim() ? t.companyNameRequired : undefined}><input id="cc" value={claimed} onChange={(e) => setClaimed(e.target.value)} autoComplete="off" /></Field>
        <Button onClick={runCheck}>Run check</Button>
        {check ? (
          <p role="status">
            <StatusBadge status={check.result} /> {check.reasons.length ? check.reasons.map(words).join(", ") : t.companyChecked}
          </p>
        ) : null}
      </Panel>
    </>
  );
}
