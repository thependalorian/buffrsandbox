"use client";

import { LoadGate, type LoadState } from "../../../../../components/domain";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useApi } from "../../../../../lib/api";
import {
  Button,
  DataTable,
  ErrorBanner,
  KpiGrid,
  PageHeader,
  Panel,
} from "../../../../../components/ui";

type Patient = Record<string, unknown>;

export default function PatientRecordPage() {
  const { fetchApi } = useApi();
  const params = useParams<{ ref: string }>();
  const ref = String(params?.ref || "");
  const [error, setError] = useState<string | null>(null);
  const [patient, setPatient] = useState<Patient | null>(null);
  const [summary, setSummary] = useState<Patient | null>(null);
  const [obs, setObs] = useState<unknown[]>([]);
  const [conds, setConds] = useState<unknown[]>([]);
  const [meds, setMeds] = useState<unknown[]>([]);
  const [allergies, setAllergies] = useState<unknown[]>([]);
  const [encs, setEncs] = useState<unknown[]>([]);
  const [state, setState] = useState<LoadState>("loading");

  const load = useCallback(async () => {
    if (!ref) return;
    setState("loading");
    setError(null);
    try {
      const [p, s, o, c, m, a, e] = await Promise.all([
        fetchApi(`/health/patients/${encodeURIComponent(ref)}`),
        fetchApi(`/health/patients/${encodeURIComponent(ref)}/summary`),
        fetchApi(`/health/patients/${encodeURIComponent(ref)}/observations`),
        fetchApi(`/health/patients/${encodeURIComponent(ref)}/conditions`),
        fetchApi(`/health/patients/${encodeURIComponent(ref)}/medications`),
        fetchApi(`/health/patients/${encodeURIComponent(ref)}/allergies`),
        fetchApi(`/health/patients/${encodeURIComponent(ref)}/encounters`),
      ]);
      if (p.ok) setPatient((p.data as { patient?: Patient })?.patient ?? (p.data as Patient));
      if (s.ok) setSummary((s.data as { summary?: Patient })?.summary ?? (s.data as Patient));
      const od = o.data as { observations?: unknown[] } | null;
      setObs(Array.isArray(od?.observations) ? od!.observations : Array.isArray(o.data) ? (o.data as unknown[]) : []);
      const cd = c.data as { conditions?: unknown[] } | null;
      setConds(Array.isArray(cd?.conditions) ? cd!.conditions : []);
      const md = m.data as { medications?: unknown[] } | null;
      setMeds(Array.isArray(md?.medications) ? md!.medications : []);
      const ad = a.data as { allergies?: unknown[] } | null;
      setAllergies(Array.isArray(ad?.allergies) ? ad!.allergies : []);
      const ed = e.data as { encounters?: unknown[] } | null;
      setEncs(Array.isArray(ed?.encounters) ? ed!.encounters : []);
      setState("ready");
    } catch {
      setError("Failed to load synthetic patient record.");
      setState("failed");
    }
  }, [fetchApi, ref]);

  useEffect(() => {
    void load();
  }, [load]);

  const rec = patient || {};
  return (
    <>
      <PageHeader
        title={`Synthetic patient record ${ref}`}
        description="Invented patient. Longitudinal timeline of synthetic data only. Not a real person."
      />
      {error && <ErrorBanner message={error} />}
      <LoadGate state={state} label="Loading record...">
        <KpiGrid
          items={[
            { label: "Observations", value: obs.length },
            { label: "Conditions", value: conds.length },
            { label: "Medications", value: meds.length },
            { label: "Allergies", value: allergies.length },
            { label: "Encounters", value: encs.length },
          ]}
        />
        <Panel title="Demographics" description="Synthetic identifiers">
          <DataTable
            caption="Demographics"
            columns={["Field", "Value"]}
            rows={Object.entries(rec).map(([k, v]) => [k, String(v ?? "—")])}
          />
        </Panel>
        {summary ? (
          <Panel title="Summary" description="Aggregated synthetic record summary">
            <DataTable
              caption="Summary"
              columns={["Field", "Value"]}
              rows={Object.entries(summary as Record<string, unknown>).map(([k, v]) => [k, String(v ?? "—")])}
            />
          </Panel>
        ) : null}
        <Panel title="Encounters">
          <DataTable caption="Encounters" columns={["ID", "Date", "Type", "Status"]} rows={encs.map((e) => {
            const r = e as Record<string, unknown>;
            return [String(r.id ?? "—"), String(r.encounter_date ?? r.date ?? "—"), String(r.encounter_type_code ?? "—"), String(r.status_code ?? "—")];
          })} />
        </Panel>
        <Panel title="Conditions">
          <DataTable caption="Conditions" columns={["Code", "Status", "Onset"]} rows={conds.map((c) => {
            const r = c as Record<string, unknown>;
            return [String(r.code ?? r.condition_code ?? "—"), String(r.status_code ?? "—"), String(r.onset_date ?? "—")];
          })} />
        </Panel>
        <Panel title="Observations">
          <DataTable caption="Observations" columns={["Code", "Value", "Unit", "Date"]} rows={obs.map((o) => {
            const r = o as Record<string, unknown>;
            return [String(r.code ?? r.observation_code ?? "—"), String(r.value_text ?? r.value ?? "—"), String(r.unit ?? "—"), String(r.observed_at ?? r.date ?? "—")];
          })} />
        </Panel>
        <Panel title="Medications">
          <DataTable caption="Medications" columns={["Code", "Status", "Dose"]} rows={meds.map((m) => {
            const r = m as Record<string, unknown>;
            return [String(r.code ?? r.medication_code ?? "—"), String(r.status_code ?? "—"), String(r.dose ?? "—")];
          })} />
        </Panel>
        <Panel title="Allergies">
          <DataTable caption="Allergies" columns={["Substance", "Severity", "Status"]} rows={allergies.map((a) => {
            const r = a as Record<string, unknown>;
            return [String(r.substance_code ?? r.code ?? "—"), String(r.severity_code ?? "—"), String(r.status_code ?? "—")];
          })} />
        </Panel>
      </LoadGate>
      <div style={{ marginTop: 12 }}>
        <Button variant="ghost" onClick={() => window.history.back()}>
          Back
        </Button>
      </div>
    </>
  );
}
