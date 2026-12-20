"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import { failureMessage, type LoadState } from "../../../components/domain";
import {
  Button,
  Callout,
  CodeBlock,
  ErrorBanner,
  Field,
  FormRow,
  KpiGrid,
  PageHeader,
  Panel,
  StatusBadge,
} from "../../../components/ui";

function asRecord(data: unknown): Record<string, unknown> {
  return data && typeof data === "object" ? (data as Record<string, unknown>) : {};
}

type Standard = {
  service_code?: string;
  display_name?: string;
  rule_code?: string;
  fee_max?: string | number | null;
  fee_min?: string | number | null;
  band_amount_min?: string | number | null;
  band_amount_max?: string | number | null;
  notes?: string | null;
  source_code?: string;
};

type Alert = {
  id: string;
  alert_kind_code?: string;
  severity_code?: string;
  message?: string;
  created_at?: string;
};

export default function EconomicsPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<LoadState>("loading");
  const [standards, setStandards] = useState<Standard[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [citation, setCitation] = useState<string>("");
  const [lastResult, setLastResult] = useState<Record<string, unknown> | null>(
    null,
  );
  const [obsFee, setObsFee] = useState("12.00");
  const [obsAmount, setObsAmount] = useState("500.00");
  // Part 7/8 (docs/ux-audit-method.md): the catalogue table had no way to
  // act on a specific row — runFeeBreachDemo always hardcoded
  // service_code: "INSTANT_P2P" regardless of what the regulator was
  // actually looking at, forcing a manual re-type in a separate panel with
  // no connection back to the row that prompted the check.
  const [selectedService, setSelectedService] = useState<Standard | null>(null);

  const refresh = useCallback(async () => {
    setError(null);
    const [s, a] = await Promise.all([
      fetchApi("/economics/standards"),
      fetchApi("/economics/alerts"),
    ]);
    const sData = asRecord(s.data);
    const aData = asRecord(a.data);
    const bad = [s, a].find((x) => !x.ok);
    if (bad) {
      setError(failureMessage(bad));
      setState("failed");
      return;
    }
    setState("ready");
    setStandards((sData.standards as Standard[]) || []);
    setCitation(String(sData.citation || ""));
    setAlerts((aData.alerts as Alert[]) || []);
  }, [fetchApi]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function runFeeBreachDemo() {
    setError(null);
    const r = await fetchApi("/economics/fee-checks", {
      method: "POST",
      body: JSON.stringify({
        service_code: selectedService?.service_code || "INSTANT_P2P",
        observed_fee: Number(obsFee),
        amount_context: Number(obsAmount),
        currency_code: "NAD",
        persist: true,
      }),
    });
    const data = asRecord(r.data);
    setLastResult(data);
    if (!r.ok) setError(String(data.error || r.error || "Fee check failed"));
    await refresh();
  }

  async function runConformance() {
    setError(null);
    const r = await fetchApi("/economics/conformance-runs", {
      method: "POST",
      body: JSON.stringify({ period_label: new Date().toISOString().slice(0, 7) }),
    });
    const data = asRecord(r.data);
    setLastResult(data);
    if (!r.ok) setError(String(data.error || r.error || "Conformance run failed"));
  }

  async function runCapitalAlert() {
    setError(null);
    const r = await fetchApi("/economics/capital-snapshots", {
      method: "POST",
      body: JSON.stringify({
        capital_held: 800000,
        capital_required: 1000000,
        currency_code: "NAD",
        notes: "Synthetic under-capital snapshot recorded from the console",
      }),
    });
    const data = asRecord(r.data);
    setLastResult(data);
    if (!r.ok) setError(String(data.error || r.error || "Capital snapshot failed"));
    await refresh();
  }

  return (
    <>
      <PageHeader
        title="Regulatory economics"
        description="A monitor for the fee caps in Payment System Determination 10 (Gazette 8816), run on synthetic data. A check here is evidence for a human reviewer. It never grants a licence."
        actions={
          <Button variant="ghost" onClick={() => void refresh()}>
            Refresh
          </Button>
        }
      />
      {error ? <ErrorBanner message={error} /> : null}
      {state === "ready" ? (
        <KpiGrid
          items={[
            { label: "Standards tracked", value: standards.length },
            {
              label: "Active alerts",
              value: alerts.length,
              trend: alerts.length > 0 ? { direction: "up", label: "needs review" } : { direction: "flat", label: "none open" },
            },
            {
              label: "P1 (critical)",
              value: alerts.filter((a) => a.severity_code === "P1").length,
            },
            {
              label: "Alert kinds",
              value: new Set(alerts.map((a) => a.alert_kind_code).filter(Boolean)).size,
            },
          ]}
        />
      ) : null}
      <Callout title="Never auto-licence" tone="warn">
        Fee checks and alerts are human-review evidence. They do not grant a payment service provider licence
        or waive a Gazette cap.
      </Callout>
      {citation ? <p className="muted">{citation}</p> : null}

      <Panel
        title="Fee standards catalogue"
        description="Seeded from Payment System Determination 10 Table 1. The 2025 notice wallet row is synthetic."
      >
        <table className="data-table">
          <caption className="sr-only">Fee standards</caption>
          <thead>
            <tr>
              <th scope="col">Service</th>
              <th scope="col">Rule</th>
              <th scope="col">Band / max</th>
              <th scope="col">Source</th>
              <th><span className="sr-only">Action</span></th>
            </tr>
          </thead>
          <tbody>
            {standards.map((row, i) => (
              <tr key={`${row.service_code}-${i}`}>
                <td>
                  <div>{row.display_name || row.service_code}</div>
                  <div className="muted" style={{ fontSize: "0.8rem" }}>
                    {row.service_code}
                  </div>
                </td>
                <td>
                  <StatusBadge status={row.rule_code || "—"} />
                </td>
                <td>
                  {row.band_amount_min != null || row.band_amount_max != null
                    ? `${row.band_amount_min ?? "—"}–${row.band_amount_max ?? "—"} `
                    : ""}
                  {row.fee_max != null ? `max N$${row.fee_max}` : ""}
                  {row.fee_min != null && row.fee_max == null
                    ? `min N$${row.fee_min}`
                    : ""}
                  {row.rule_code === "FREE" ? "free" : ""}
                </td>
                <td>{row.source_code || "—"}</td>
                <td>
                  <Button variant="ghost" onClick={() => setSelectedService(row)}>
                    Check fee
                  </Button>
                </td>
              </tr>
            ))}
            {standards.length === 0 ? (
              <tr>
                <td colSpan={5}>{state === "loading" ? copy.workbench.states.loading : state === "failed" ? copy.workbench.states.unavailable : copy.workbench.states.empty}</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </Panel>

      <Panel
        title="Demos"
        description={
          selectedService
            ? `Checking: ${selectedService.display_name || selectedService.service_code} (${selectedService.service_code})`
            : "Checking INSTANT_P2P (the default). Pick \"Check fee\" on a row above to check a different service."
        }
        actions={
          selectedService ? (
            <Button variant="ghost" onClick={() => setSelectedService(null)}>
              Clear
            </Button>
          ) : undefined
        }
      >
        <FormRow columns={2}>
          <Field id="obsAmt" label="Amount" required hint="In NAD, for the transaction the fee applies to.">
            <input
              id="obsAmt"
              value={obsAmount}
              onChange={(e) => setObsAmount(e.target.value)}
            />
          </Field>
          <Field id="obsFee" label="Observed fee" required hint="In NAD, as charged.">
            <input
              id="obsFee"
              value={obsFee}
              onChange={(e) => setObsFee(e.target.value)}
            />
          </Field>
        </FormRow>
        <div className="page-header-actions" style={{ marginBottom: "0.75rem" }}>
          <Button onClick={() => void runFeeBreachDemo()} disabled={obsAmount.trim() === "" || obsFee.trim() === ""}>
            Check {selectedService?.service_code || "INSTANT_P2P"} fee
          </Button>
        </div>
        <div className="page-header-actions">
          <Button variant="ghost" onClick={() => void runConformance()}>
            Open conformance run
          </Button>
          <Button variant="ghost" onClick={() => void runCapitalAlert()}>
            Record synthetic under-capital snapshot (800,000 held, 1,000,000 required)
          </Button>
        </div>
      </Panel>

      <Panel title="Alerts" description="Append-only economics_alerts">
        <ul className="stack">
          {alerts.map((a) => (
            <li key={a.id}>
              <StatusBadge status={a.severity_code || "UNKNOWN"} />{" "}
              <strong>{a.alert_kind_code}</strong>: {a.message}
            </li>
          ))}
          {alerts.length === 0 ? <li>{state === "loading" ? copy.workbench.states.loading : state === "failed" ? copy.workbench.states.unavailable : "No alerts are open."}</li> : null}
        </ul>
      </Panel>

      {lastResult ? (
        <Panel title="Last result">
          <CodeBlock value={lastResult} />
        </Panel>
      ) : null}
    </>
  );
}
