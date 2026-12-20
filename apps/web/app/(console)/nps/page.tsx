"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import {
  Button,
  Callout,
  ErrorBanner,
  PageHeader,
  Panel,
  ReasonModal,
  StatusBadge,
  Tabs,
} from "../../../components/ui";

const RAIL_TABS = [
  { id: "niss", label: "NISS RTGS" },
  { id: "ips", label: "IPS push" },
  { id: "ach", label: "Namclear ACH" },
  { id: "card", label: "Card" },
  { id: "emoney", label: "E-money" },
  { id: "ussd", label: "USSD" },
] as const;

type Account = {
  participant_code?: string;
  balance?: string | number;
  currency_code?: string;
};

type Cycle = {
  id: string;
  label?: string;
  cut_off_at?: string;
  status?: string;
  weekday_code?: string;
};

function asRecord(data: unknown): Record<string, unknown> {
  return data && typeof data === "object" ? (data as Record<string, unknown>) : {};
}

export default function NpsPage() {
  const { fetchApi } = useApi();
  const [closeId, setCloseId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deck, setDeck] = useState<Record<string, unknown> | null>(null);
  const [deckState, setDeckState] = useState<"loading" | "ready" | "failed">("loading");
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [cycles, setCycles] = useState<Cycle[]>([]);
  const [rtgsAmount, setRtgsAmount] = useState("1000.00");
  const [instantAmount, setInstantAmount] = useState("50.00");
  const [lastResult, setLastResult] = useState<Record<string, unknown> | null>(
    null,
  );
  const [busy, setBusy] = useState<string | null>(null);
  const [railTab, setRailTab] = useState<(typeof RAIL_TABS)[number]["id"]>("niss");

  const refresh = useCallback(async () => {
    setError(null);
    const r = await fetchApi("/observation/deck/nps");
    const data = asRecord(r.data);
    if (!r.ok) {
      setError(r.status === 403 ? copy.workbench.states.noPermission : String(data.error || r.error || "Failed to load National Payment System deck"));
      setDeckState("failed");
      return;
    }
    setDeck(data);
    setDeckState("ready");
    const acct = data.settlement_accounts as Account[] | { accounts?: Account[] };
    setAccounts(Array.isArray(acct) ? acct : acct?.accounts || []);
    setCycles((data.ach_cycles as Cycle[]) || []);
  }, [fetchApi]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function runRtgs() {
    setError(null);
    setBusy("rtgs");
    const r = await fetchApi("/niss/settlements/rtgs", {
      method: "POST",
      body: JSON.stringify({
        debtor_participant_code: "FNB",
        creditor_participant_code: "BW",
        amount: Number(rtgsAmount),
        currency_code: "NAD",
        priority_code: "HIGH_VALUE",
      }),
    });
    const data = asRecord(r.data);
    setLastResult({ path: "RTGS", ...data });
    if (!r.ok) setError(String(data.error || r.error || "RTGS failed"));
    setBusy(null);
    await refresh();
  }

  async function runInstant() {
    setError(null);
    setBusy("instant");
    const r = await fetchApi("/ips/payments", {
      method: "POST",
      body: JSON.stringify({
        debtor_participant_code: "FNB",
        creditor_participant_code: "BW",
        amount: Number(instantAmount),
        currency_code: "NAD",
        use_case_code: "P2P",
        payee_name: "Sandbox Payee",
        run_cop: false,
      }),
    });
    const data = asRecord(r.data);
    setLastResult({ path: "INSTANT", ...data });
    if (!r.ok) setError(String(data.error || r.error || "IPS payment failed"));
    setBusy(null);
    await refresh();
  }

  async function runAchBatch() {
    setError(null);
    setBusy("ach");
    const instr = await fetchApi("/namclear/instructions", {
      method: "POST",
      body: JSON.stringify({
        debtor_participant_code: "FNB",
        creditor_participant_code: "BW",
        amount: 250.0,
        currency_code: "NAD",
        stream_code: "EnCr",
      }),
    });
    const instrData = asRecord(instr.data);
    if (!instr.ok) {
      setError(String(instrData.error || instr.error || "Instruction failed"));
      setLastResult(instrData);
      setBusy(null);
      return;
    }
    const batch = await fetchApi("/namclear/batches/run", {
      method: "POST",
      body: JSON.stringify({ stream_code: "EnCr" }),
    });
    const batchData = asRecord(batch.data);
    setLastResult({ path: "ACH_EnCr", instruction: instrData, batch: batchData });
    if (!batch.ok) setError(String(batchData.error || batch.error || "Batch failed"));
    setBusy(null);
    await refresh();
  }

  async function closeCycle(id: string, reason: string) {
    setBusy(`cycle-${id}`);
    const r = await fetchApi(`/namclear/cycles/${id}/close`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    });
    const data = asRecord(r.data);
    setLastResult({ path: "CYCLE_CLOSE", ...data });
    setBusy(null);
    await refresh();
  }

  async function runCardAuth() {
    setError(null);
    setBusy("card");
    const r = await fetchApi("/card/authorizations", {
      method: "POST",
      body: JSON.stringify({
        amount: 75,
        token_ref: "tok_nps_console",
        presentment_code: "CNP",
        merchant_country: "NA",
        merchant_ref: "NPS Console Merchant",
      }),
    });
    const data = asRecord(r.data);
    setLastResult({ path: "CARD", ...data });
    if (!r.ok) setError(String(data.error || r.error || "Card auth failed"));
    setBusy(null);
    await refresh();
  }

  async function runEmoneyIssue() {
    setError(null);
    setBusy("emoney");
    const w = await fetchApi("/emoney/wallets", {
      method: "POST",
      body: JSON.stringify({ customer_ref: `nps_${Date.now()}`, tier_code: "TIER_1" }),
    });
    const wallet = asRecord(w.data);
    if (!w.ok || !wallet.id) {
      setError(String(wallet.error || w.error || "Wallet create failed"));
      setLastResult(wallet);
      setBusy(null);
      return;
    }
    const m = await fetchApi(`/emoney/wallets/${wallet.id}/movements`, {
      method: "POST",
      body: JSON.stringify({
        kind_code: "ISSUE",
        amount: 100,
        idempotency_key: `nps-issue-${wallet.id}`,
      }),
    });
    const move = asRecord(m.data);
    const recon = await fetchApi("/emoney/float-reconciliations", {
      method: "POST",
      body: JSON.stringify({}),
    });
    const float = asRecord(recon.data);
    setLastResult({ path: "EMONEY", wallet, move, float });
    if (!m.ok) setError(String(move.error || m.error || "Issue failed"));
    setBusy(null);
    await refresh();
  }

  async function runChannelUssd() {
    setError(null);
    setBusy("ussd");
    const r = await fetchApi("/channel/sessions", {
      method: "POST",
      body: JSON.stringify({ channel_code: "USSD", customer_ref: "nps_ussd" }),
    });
    const data = asRecord(r.data);
    setLastResult({ path: "CHANNEL_USSD", ...data });
    if (!r.ok) setError(String(data.error || r.error || "Channel session failed"));
    setBusy(null);
    await refresh();
  }

  const services = (deck?.services || {}) as Record<
    string,
    { status?: string; service?: string }
  >;

  return (
    <>
      <ReasonModal
        open={closeId !== null}
        title={copy.enteredReasons.closeCycleTitle}
        confirmLabel={copy.enteredReasons.closeCycleConfirm}
        onClose={() => setCloseId(null)}
        onConfirm={(reason) => {
          const id = closeId;
          setCloseId(null);
          if (id) void closeCycle(id, reason);
        }}
      />
      <PageHeader
        title="National Payment System console"
        description="Simulated financial market infrastructure on synthetic data: Namclear, IPS, NISS, SADC-RTGS, card, e-money, channels, National Payment System 2030 and economics. It is not the live Bank of Namibia system."
        actions={
          <Button variant="ghost" onClick={() => void refresh()}>
            Refresh
          </Button>
        }
      />
      <Callout title={copy.workbench.rails.simulationTitle}>{copy.workbench.rails.simulationBody}</Callout>
      <Callout title={copy.workbench.rails.statesTitle}>{copy.workbench.rails.statesBody}</Callout>
      {error ? <ErrorBanner message={error} /> : null}

      <Panel title="Service health" description={copy.workbench.rails.healthBody}>
        <div className="kpi-grid">
          {[
            "namclear",
            "niss",
            "ips",
            "sadc",
            "card",
            "emoney",
            "channel",
            "nps_roadmap",
            "economics",
          ].map((key) => {
            const s = services[key];
            const known = deckState === "ready" && s !== undefined;
            const ok = s?.status === "ok";
            return (
              <div key={key} className="kpi">
                <div className="kpi-label">{key}</div>
                <div className="kpi-value">
                  <StatusBadge status={known ? (ok ? "OK" : "DOWN") : "UNKNOWN"} />
                </div>
              </div>
            );
          })}
        </div>
      </Panel>

      <Panel
        title="Settlement accounts (NISS)"
        description="Bank of Namibia settlement account balances. Sandbox NUMERIC NAD"
      >
        <table className="data-table">
          <caption className="sr-only">Settlement account balances</caption>
          <thead>
            <tr>
              <th scope="col">Participant</th>
              <th scope="col">Balance</th>
              <th scope="col">CCY</th>
            </tr>
          </thead>
          <tbody>
            {accounts.map((a, i) => (
              <tr key={`${a.participant_code}-${i}`}>
                <td>{a.participant_code}</td>
                <td>{a.balance === undefined || a.balance === null ? copy.workbench.ledger.notRecorded : String(a.balance)}</td>
                <td>{a.currency_code || copy.workbench.ledger.notRecorded}</td>
              </tr>
            ))}
            {accounts.length === 0 ? (
              <tr>
                <td colSpan={3}>{deckState === "loading" ? copy.workbench.states.loading : deckState === "failed" ? copy.workbench.states.unavailable : copy.workbench.states.empty}</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </Panel>

      <Panel
        title="ACH cycles (Namclear)"
        description="Weekday 12h00 / 16h40; Saturday 13h00 Africa/Windhoek. IPS does not wait on these."
      >
        <ul className="stack">
          {cycles.map((c) => (
            <li key={c.id} className="stack" style={{ marginBottom: "0.5rem" }}>
              <span>
                {c.label || c.id} · {c.weekday_code} · cut-off{" "}
                {c.cut_off_at ? new Date(c.cut_off_at).toLocaleString() : "—"}{" "}
                <StatusBadge status={c.status || "UNKNOWN"} />
              </span>
              {c.status === "OPEN" ? (
                <Button
                  variant="ghost"
                  onClick={() => setCloseId(c.id)}
                  disabled={busy === `cycle-${c.id}`}
                >
                  {busy === `cycle-${c.id}` ? "Closing…" : "Close"}
                </Button>
              ) : null}
            </li>
          ))}
          {cycles.length === 0 ? <li>No cycles loaded</li> : null}
        </ul>
      </Panel>

      {/* Row from docs/ux-audit-method.md Part 8's per-page layout tracking
          ("nps": Dashboard — Not done, still a long stacked form): split
          into a tabbed rail-picker so only one rail's own controls are
          visible at a time, instead of six unrelated triggers stacked in
          one panel with no grouping. */}
      <Panel title="Demo rails" description="Direct financial market infrastructure calls (bypass payment initiation consent for operator demo)">
        <Callout title="Consent bypass" tone="warn">
          These demo actions call the rails directly and skip the payment initiation consent
          flow. They exist for operator demonstration only. Never wire this path to a real
          participant or customer instruction.
        </Callout>
        <div style={{ marginBottom: "0.75rem" }}>
          <Tabs items={[...RAIL_TABS]} value={railTab} onChange={(id) => setRailTab(id as (typeof RAIL_TABS)[number]["id"])} />
        </div>
        {railTab === "niss" && (
          <div className="page-header-actions">
            <div className="field">
              <label htmlFor="rtgsAmt">RTGS amount</label>
              <input
                id="rtgsAmt"
                value={rtgsAmount}
                onChange={(e) => setRtgsAmount(e.target.value)}
              />
            </div>
            <Button onClick={() => void runRtgs()} disabled={busy === "rtgs"}>
              {busy === "rtgs" ? "Sending…" : "NISS RTGS"}
            </Button>
          </div>
        )}
        {railTab === "ips" && (
          <div className="page-header-actions">
            <div className="field">
              <label htmlFor="ipsAmt">Instant amount</label>
              <input
                id="ipsAmt"
                value={instantAmount}
                onChange={(e) => setInstantAmount(e.target.value)}
              />
            </div>
            <Button onClick={() => void runInstant()} disabled={busy === "instant"}>
              {busy === "instant" ? "Sending…" : "IPS push"}
            </Button>
          </div>
        )}
        {railTab === "ach" && (
          <Button onClick={() => void runAchBatch()} disabled={busy === "ach"}>
            {busy === "ach" ? "Running…" : "Namclear EnCr batch → NISS"}
          </Button>
        )}
        {railTab === "card" && (
          <Button onClick={() => void runCardAuth()} disabled={busy === "card"}>
            {busy === "card" ? "Authorizing…" : "Card CNP auth"}
          </Button>
        )}
        {railTab === "emoney" && (
          <Button onClick={() => void runEmoneyIssue()} disabled={busy === "emoney"}>
            {busy === "emoney" ? "Issuing…" : "E-money issue + float"}
          </Button>
        )}
        {railTab === "ussd" && (
          <Button onClick={() => void runChannelUssd()} disabled={busy === "ussd"}>
            {busy === "ussd" ? "Starting…" : "Unstructured supplementary service data session"}
          </Button>
        )}
      </Panel>

      {lastResult ? (
        <Panel title="Last result">
          <pre style={{ whiteSpace: "pre-wrap", fontSize: "0.85rem" }}>
            {JSON.stringify(lastResult, null, 2)}
          </pre>
        </Panel>
      ) : null}
    </>
  );
}
