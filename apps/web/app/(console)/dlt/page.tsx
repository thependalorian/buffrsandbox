"use client";

import { useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import { RailStateTimeline } from "../../../components/domain";
import {
  Button,
  Callout,
  CodeBlock,
  ErrorBanner,
  Field,
  PageHeader,
  StatusBadge,
  StepPanel,
  Steps,
} from "../../../components/ui";
import { CapabilityClassNote } from "../../../components/CapabilityClassNote";

function asRecord(data: unknown): Record<string, unknown> {
  return data && typeof data === "object" ? (data as Record<string, unknown>) : {};
}

type Block = { block_number: number; previous_hash?: string | null; block_hash: string; created_at?: string };

function blocksOf(chain: Record<string, unknown>): Block[] {
  return Array.isArray(chain.blocks) ? (chain.blocks as Block[]) : [];
}

export default function DltPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [session, setSession] = useState<Record<string, unknown> | null>(null);
  const [block, setBlock] = useState<Record<string, unknown> | null>(null);
  const [chain, setChain] = useState<Record<string, unknown> | null>(null);
  const [txNote, setTxNote] = useState("sandbox-payment-settlement");
  const [busy, setBusy] = useState<"session" | "block" | "chain" | null>(null);

  async function createSession() {
    setError(null);
    setBusy("session");
    const r = await fetchApi("/dlt/sessions", {
      method: "POST",
      body: JSON.stringify({ network_profile: "besu-dev" }),
    });
    setBusy(null);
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
    setBusy("block");
    const r = await fetchApi(`/dlt/sessions/${session.id}/blocks`, {
      method: "POST",
      body: JSON.stringify({
        payload: { type: "TX", note: txNote, ts: new Date().toISOString() },
      }),
    });
    setBusy(null);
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
    setBusy("chain");
    const r = await fetchApi(`/dlt/sessions/${session.id}/chain`);
    setBusy(null);
    const data = asRecord(r.data);
    if (!r.ok) {
      setError(String(data.error || r.error || "Chain load failed"));
      return;
    }
    setChain(data);
  }

  return (
    <>
      <PageHeader
        title="Distributed ledger sandbox"
        description="A Postgres-backed stand-in chain. A session starts at genesis, you append blocks and you inspect the hash chain."
      />
      <CapabilityClassNote code="DLT_SANDBOX" />
      {error ? <ErrorBanner message={error} /> : null}
      <Callout title={copy.workbench.standIns.dltTitle} tone="warn">
        {copy.workbench.standIns.dltBody}
      </Callout>
      <Steps items={["Session", "Append block", "View chain"]} current={step} />

      <StepPanel title="Session" index={0} current={step}>
        <Button onClick={() => void createSession()} disabled={busy === "session"}>
          {busy === "session" ? "Creating…" : "Create distributed ledger session"}
        </Button>
      </StepPanel>

      <StepPanel title="Append block" index={1} current={step} onEdit={() => setStep(1)}>
        {session ? (
          <div style={{ marginBottom: "1rem" }}>
            <StatusBadge status={String(session.status || "READY")} />
            <p className="muted">id {String(session.id)}</p>
            <CodeBlock value={session} />
          </div>
        ) : null}
        <Field id="dltNote" label="Payload note">
          <input id="dltNote" value={txNote} onChange={(e) => setTxNote(e.target.value)} />
        </Field>
        <Button disabled={!session || busy === "block"} onClick={() => void appendBlock()}>
          {busy === "block" ? "Appending…" : "Append block"}
        </Button>
      </StepPanel>

      <StepPanel title="View chain" index={2} current={step} onEdit={() => setStep(2)}>
        {block ? (
          <div style={{ marginBottom: "1rem" }}>
            <CodeBlock value={block} />
          </div>
        ) : null}
        <Button disabled={!session || busy === "chain"} onClick={() => void loadChain()}>
          {busy === "chain" ? "Loading…" : "Load chain"}
        </Button>
        {chain ? (
          <div style={{ marginTop: "1rem" }}>
            <RailStateTimeline
              entries={blocksOf(chain).map((b) => ({
                key: String(b.block_number),
                label: `Block ${b.block_number}`,
                state: Number(b.block_number) === 0 ? "GENESIS" : "LINKED",
                at: b.created_at,
                detail: `${b.block_hash} follows ${b.previous_hash ?? "nothing"}`,
              }))}
            />
          </div>
        ) : null}
      </StepPanel>
    </>
  );
}
