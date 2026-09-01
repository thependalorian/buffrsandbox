"use client";

import { useState } from "react";
import { useApi } from "../../../lib/api";
import {
  Button,
  Callout,
  CodeBlock,
  ErrorBanner,
  Field,
  PageHeader,
  Panel,
  StatusBadge,
  Steps,
} from "../../../components/ui";

function asRecord(data: unknown): Record<string, unknown> {
  return data && typeof data === "object" ? (data as Record<string, unknown>) : {};
}

export default function DltPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [session, setSession] = useState<Record<string, unknown> | null>(null);
  const [block, setBlock] = useState<Record<string, unknown> | null>(null);
  const [chain, setChain] = useState<Record<string, unknown> | null>(null);
  const [txNote, setTxNote] = useState("sandbox-payment-settlement");

  async function createSession() {
    setError(null);
    const r = await fetchApi("/dlt/sessions", {
      method: "POST",
      body: JSON.stringify({ network_profile: "besu-dev" }),
    });
    const data = asRecord(r.data);
    if (!r.ok) {
      setError(String(data.error || r.error || "Session create failed"));
      return;
    }
    setSession(data);
    setBlock(null);
    setChain(null);
    setStep(1);
  }

  async function appendBlock() {
    if (!session?.id) return;
    setError(null);
    const r = await fetchApi(`/dlt/sessions/${session.id}/blocks`, {
      method: "POST",
      body: JSON.stringify({
        payload: { type: "TX", note: txNote, ts: new Date().toISOString() },
      }),
    });
    const data = asRecord(r.data);
    if (!r.ok) {
      setError(String(data.error || r.error || "Append block failed"));
      return;
    }
    setBlock(data);
    setStep(2);
  }

  async function loadChain() {
    if (!session?.id) return;
    setError(null);
    const r = await fetchApi(`/dlt/sessions/${session.id}/chain`);
    const data = asRecord(r.data);
    if (!r.ok) {
      setError(String(data.error || r.error || "Chain load failed"));
      return;
    }
    setChain(data);
    setStep(3);
  }

  return (
    <>
      <PageHeader
        title="Distributed ledger sandbox"
        description="Postgres-backed Hyperledger Besu stand-in chain: genesis on provision, append blocks, inspect hash chain."
      />
      {error ? <ErrorBanner message={error} /> : null}
      <Callout title="Sandbox only" tone="info">
        Append-only ledger per session. Not a live Hyperledger Besu node or mainnet.
      </Callout>
      <Steps items={["Session", "Append block", "View chain"]} current={step} />

      <Panel title="1. Provision session">
        <Button onClick={() => void createSession()}>Create distributed ledger session</Button>
        {session ? (
          <div style={{ marginTop: "1rem" }}>
            <StatusBadge status={String(session.status || "READY")} />
            <p className="muted">id {String(session.id)}</p>
            <CodeBlock value={session} />
          </div>
        ) : null}
      </Panel>

      <Panel title="2. Append transaction block">
        <Field id="dltNote" label="Payload note">
          <input id="dltNote" value={txNote} onChange={(e) => setTxNote(e.target.value)} />
        </Field>
        <Button variant="ghost" disabled={!session} onClick={() => void appendBlock()}>
          Append block
        </Button>
        {block ? <CodeBlock value={block} /> : null}
      </Panel>

      <Panel title="3. Inspect chain">
        <Button variant="ghost" disabled={!session} onClick={() => void loadChain()}>
          Load chain
        </Button>
        {chain ? <CodeBlock value={chain} /> : null}
      </Panel>
    </>
  );
}
