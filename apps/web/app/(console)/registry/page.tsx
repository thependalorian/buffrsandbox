"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import { CompanyRegistry } from "./company-registry";
import { Button, DataTable, EmptyState, ErrorBanner, Field, LiveStatus, PageHeader, Panel, Skeleton, StatusBadge, Tabs } from "../../../components/ui";

// nprs-simulator-service, proof-of-life-service and nsa-simulator-service, reached through the gateway prefixes /nprs, /proof-of-life and /nsa.

type Tab = "subjects" | "review" | "geography" | "return" | "company";
type Subject = { id: string; synthetic_party_id: string; status: string; death_review_status: string; created_at: string };
type Unit = { code: string; name: string; unit_type_code: string; population: number; parent_code: string | null };
type Clearance = { cleared: boolean; reasons: string[]; life_status: string };

export default function RegistryPage() {
  const { fetchApi } = useApi();
  const [tab, setTab] = useState<Tab>("subjects");
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [subjectsState, setSubjectsState] = useState<"loading" | "ready" | "failed">("loading");
  const [unitsState, setUnitsState] = useState<"loading" | "ready" | "failed">("loading");
  const [touched, setTouched] = useState(false);
  const t = copy.consoleStates.registry;
  const [clearance, setClearance] = useState<Record<string, Clearance>>({});
  const [partyId, setPartyId] = useState("");
  const [nationalId, setNationalId] = useState("");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [units, setUnits] = useState<Unit[]>([]);
  const [unitType, setUnitType] = useState("REGION");
  const [ret, setRet] = useState<{ body: { national_population: number; regions: Array<{ code: string; name: string; population: number }> }; signature: string; content_hash: string } | null>(null);

  const loadSubjects = useCallback(async () => {
    const r = await fetchApi("/nprs/subjects");
    if (!r.ok) {
      setSubjectsState("failed");
      return setError(r.error || copy.gatewayDown);
    }
    setSubjectsState("ready");
    setSubjects(((r.data as { subjects?: Subject[] })?.subjects) ?? []);
  }, [fetchApi]);

  const loadUnits = useCallback(async (type: string) => {
    setUnitsState("loading");
    const r = await fetchApi(`/nsa/geo/units?type=${type}`);
    if (!r.ok) {
      setUnitsState("failed");
      return setError(r.error || copy.gatewayDown);
    }
    setUnitsState("ready");
    setUnits(((r.data as { units?: Unit[] })?.units) ?? []);
  }, [fetchApi]);

  useEffect(() => {
    setError(null);
    if (tab === "subjects" || tab === "review") void loadSubjects();
    if (tab === "geography") void loadUnits(unitType);
  }, [tab, unitType, loadSubjects, loadUnits]);

  async function act(path: string, body: unknown, done: string) {
    setError(null);
    const r = await fetchApi(path, { method: "POST", body: JSON.stringify(body) });
    if (!r.ok) return setError(r.error || "That did not work");
    setNote(done);
    await loadSubjects();
    return r;
  }

  async function register() {
    setTouched(true);
    if (!partyId.trim() || !nationalId.trim()) return;
    const r = await act("/nprs/subjects", { synthetic_party_id: partyId, national_id: nationalId }, "Subject registered. Run a match to move it from pending.");
    if (r) { setNationalId(""); }
  }

  async function seeClearance(id: string) {
    const r = await fetchApi(`/proof-of-life/subjects/${id}/payment-clearance`);
    if (!r.ok) return setError(r.error || "Could not read the clearance");
    setClearance((c) => ({ ...c, [id]: r.data as Clearance }));
  }

  async function loadReturn() {
    setError(null);
    const r = await fetchApi("/nsa/statistics/returns/population");
    if (!r.ok) return setError(r.error || copy.gatewayDown);
    setRet(r.data as typeof ret);
  }

  const pending = subjects.filter((s) => s.death_review_status === "PENDING_REVIEW");

  return (
    <>
      <PageHeader title={copy.nav.registry} description={copy.registry.notice} />
      {error ? <ErrorBanner message={error} /> : null}
      {note ? <p className="muted" role="status">{note}</p> : null}
      <LiveStatus message={subjectsState === "loading" && tab !== "geography" ? t.loadingSubjects : unitsState === "loading" && tab === "geography" ? t.loadingGeography : ""} />
      <Tabs
        value={tab}
        onChange={(id) => { setNote(null); setTab(id as Tab); }}
        items={[{ id: "subjects", label: "Subjects" }, { id: "review", label: subjectsState === "ready" ? `${t.reviewLabel} (${pending.length})` : t.reviewLabel }, { id: "geography", label: "Geography" }, { id: "return", label: "Signed return" }, { id: "company", label: copy.registry.companyTab }]}
      />

      {tab === "subjects" ? (
        <>
          <Panel title={copy.registry.subjectsTitle} description={copy.registry.subjectsHelp}>
            {subjectsState === "loading" ? (
              <Skeleton />
            ) : subjectsState === "failed" ? (
              <ErrorBanner message={t.failedSubjects} />
            ) : subjects.length === 0 ? (
              <EmptyState title={copy.registry.subjectsEmpty} />
            ) : (
              <DataTable
                caption={t.subjectsCaption}
                columns={["Subject", "Identity", "Death review", "Payment", "Action"]}
                rows={subjects.map((s) => [
                  s.id.slice(0, 8),
                  <StatusBadge key={`i-${s.id}`} status={s.status} />,
                  <StatusBadge key={`d-${s.id}`} status={s.death_review_status} />,
                  clearance[s.id] ? (
                    <span key={`c-${s.id}`}>{clearance[s.id].cleared ? "Cleared" : `Held: ${clearance[s.id].reasons.map((r) => r.toLowerCase().replace(/_/g, " ")).join(", ")}`}</span>
                  ) : "-",
                  <span key={`a-${s.id}`} className="page-header-actions">
                    <Button variant="ghost" onClick={() => seeClearance(s.id)}>Check payment</Button>
                    <Button variant="ghost" onClick={() => act(`/proof-of-life/checks`, { nprs_identity_record_id: s.id, method_code: "MOBILE", template: crypto.randomUUID() }, "Mobile liveness check recorded.")}>Liveness check</Button>
                    {s.death_review_status === "NONE" ? <Button variant="ghost" onClick={() => act(`/nprs/subjects/${s.id}/death-signal`, { source_code: "CITIZEN_REPORT" }, "Death signal raised. Payments are held until an operator decides.")}>Raise death signal</Button> : null}
                  </span>,
                ])}
              />
            )}
            <p className="muted">{copy.registry.clearanceHelp}</p>
          </Panel>
          <Panel title={copy.registry.registerTitle} description={copy.registry.registerHelp}>
            <Field label="Synthetic party id" id="rp" required error={touched && !partyId.trim() ? t.partyRequired : undefined}><input id="rp" value={partyId} onChange={(e) => setPartyId(e.target.value)} /></Field>
            <Field label="Identity number (made up)" id="rn" required error={touched && !nationalId.trim() ? t.idRequired : undefined}><input id="rn" value={nationalId} onChange={(e) => setNationalId(e.target.value)} autoComplete="off" /></Field>
            <div className="page-header-actions">
              <Button onClick={register}>Register</Button>
              <Button variant="ghost" onClick={() => act("/nprs/match", { national_id: nationalId }, "Match request answered. See the subject list for the new state.")} disabled={!nationalId.trim()}>Match</Button>
            </div>
          </Panel>
        </>
      ) : null}

      {tab === "review" ? (
        <Panel title={copy.registry.reviewTitle} description={copy.registry.reviewHelp}>
          {subjectsState === "loading" ? (
            <Skeleton />
          ) : subjectsState === "failed" ? (
            <ErrorBanner message={t.failedSubjects} />
          ) : pending.length === 0 ? (
            <EmptyState title={copy.registry.reviewEmpty} />
          ) : (
            <DataTable
              caption={t.reviewCaption}
              columns={["Subject", "Resolution notes", "Decision"]}
              rows={pending.map((s) => [
                s.id.slice(0, 8),
                <input key={`n-${s.id}`} aria-label="Resolution notes" value={notes[s.id] ?? ""} onChange={(e) => setNotes((n) => ({ ...n, [s.id]: e.target.value }))} placeholder="Why" />,
                <span key={`b-${s.id}`} className="page-header-actions">
                  <Button onClick={() => act(`/nprs/subjects/${s.id}/death-signal/confirm`, { notes: notes[s.id] }, "Death confirmed and recorded.")} disabled={!notes[s.id]?.trim()}>Confirm death</Button>
                  <Button variant="ghost" onClick={() => act(`/nprs/subjects/${s.id}/death-signal/dispute`, { notes: notes[s.id] }, "Signal disputed and recorded.")} disabled={!notes[s.id]?.trim()}>Dispute signal</Button>
                </span>,
              ])}
            />
          )}
        </Panel>
      ) : null}

      {tab === "geography" ? (
        <Panel title={copy.registry.geoTitle} description={copy.registry.geoHelp}>
          <Field id="ut" label="Level">
            <select id="ut" value={unitType} onChange={(e) => setUnitType(e.target.value)}>
              <option value="REGION">Regions</option>
              <option value="CONSTITUENCY">Constituencies</option>
            </select>
          </Field>
          {unitsState === "loading" ? (
            <Skeleton />
          ) : unitsState === "failed" ? (
            <ErrorBanner message={t.failedGeography} />
          ) : (
            <DataTable
              caption={t.geographyCaption}
              emptyTitle={t.geographyEmpty}
              columns={["Code", "Name", "Region", "Population"]}
              rows={units.map((u) => [u.code, u.name, u.parent_code ?? copy.observation.notAvailable, Number(u.population).toLocaleString("en-NA")])}
            />
          )}
        </Panel>
      ) : null}

      {tab === "company" ? <CompanyRegistry /> : null}

      {tab === "return" ? (
        <Panel title={copy.registry.returnTitle} description={copy.registry.returnHelp}>
          <Button onClick={loadReturn}>Generate signed return</Button>
          {ret ? (
            <>
              <p>National population: <strong>{ret.body.national_population.toLocaleString("en-NA")}</strong></p>
              <DataTable caption={t.regionsCaption} columns={["Region", "Population"]} rows={ret.body.regions.map((r) => [`${r.name} (${r.code})`, r.population.toLocaleString("en-NA")])} />
              <p className="muted">SHA-256 <code>{ret.content_hash}</code></p>
              <p className="muted">Signature <code>{ret.signature}</code></p>
            </>
          ) : null}
        </Panel>
      ) : null}
    </>
  );
}
