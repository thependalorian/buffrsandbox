"use client";

import { useState } from "react";
import { useApi } from "../../../lib/api";
import {
  Button,
  Callout,
  CodeBlock,
  ErrorBanner,
  Field,
  FormRow,
  PageHeader,
  Panel,
  StatusBadge,
  Steps,
} from "../../../components/ui";

function asRecord(data: unknown): Record<string, unknown> {
  return data && typeof data === "object" ? (data as Record<string, unknown>) : {};
}

export default function TokenisationPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [assetCode, setAssetCode] = useState("SBX-NAD-01");
  const [displayName, setDisplayName] = useState("Sandbox deposit token");
  const [quantity, setQuantity] = useState("1000.00");
  const [recipient, setRecipient] = useState("wallet-sandbox-001");
  const [asset, setAsset] = useState<Record<string, unknown> | null>(null);
  const [mint, setMint] = useState<Record<string, unknown> | null>(null);
  const [executed, setExecuted] = useState<Record<string, unknown> | null>(null);

  async function createAsset() {
    setError(null);
    const r = await fetchApi("/tokenisation/assets", {
      method: "POST",
      body: JSON.stringify({
        asset_code: assetCode,
        display_name: displayName,
        currency_code: "NAD",
      }),
    });
    const data = asRecord(r.data);
    if (!r.ok) {
      setError(String(data.error || r.error || "Asset create failed"));
      return;
    }
    setAsset(data);
    setMint(null);
    setExecuted(null);
    setStep(1);
  }

  async function activateAsset() {
    if (!asset?.id) return;
    setError(null);
    const r = await fetchApi(`/tokenisation/assets/${asset.id}/activate`, { method: "POST" });
    const data = asRecord(r.data);
    if (!r.ok) {
      setError(String(data.error || r.error || "Activate failed"));
      return;
    }
    setAsset({ ...asset, ...data });
    setStep(2);
  }

  async function requestMint() {
    if (!asset?.id) return;
    setError(null);
    const r = await fetchApi("/tokenisation/mints", {
      method: "POST",
      body: JSON.stringify({
        asset_id: asset.id,
        quantity: Number(quantity),
        recipient_ref: recipient,
      }),
    });
    const data = asRecord(r.data);
    if (!r.ok) {
      setError(String(data.error || r.error || "Mint request failed"));
      return;
    }
    setMint(data);
    setStep(3);
  }

  async function executeMint() {
    if (!mint?.id) return;
    setError(null);
    const r = await fetchApi(`/tokenisation/mints/${mint.id}/execute`, { method: "POST" });
    const data = asRecord(r.data);
    if (!r.ok) {
      setError(String(data.error || r.error || "Mint execute failed"));
      return;
    }
    setExecuted(data);
    setStep(4);
  }

  return (
    <>
      <PageHeader
        title="Tokenisation sandbox"
        description="Draft asset, activate, mint to recipient. Sandbox ledger only."
      />
      {error ? <ErrorBanner message={error} /> : null}
      <Callout title="Sandbox only" tone="info">
        Not a live securities registry or on-chain mainnet deployment.
      </Callout>
      <Steps items={["Asset", "Activate", "Mint", "Executed"]} current={step} />

      <Panel title="1. Create asset">
        <FormRow columns={2}>
          <Field id="tokCode" label="Asset code">
            <input id="tokCode" value={assetCode} onChange={(e) => setAssetCode(e.target.value)} />
          </Field>
          <Field id="tokName" label="Display name">
            <input id="tokName" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
          </Field>
        </FormRow>
        <Button onClick={() => void createAsset()}>Create asset</Button>
        {asset ? (
          <div style={{ marginTop: "1rem" }}>
            <StatusBadge status={String(asset.status || "DRAFT")} />
            <CodeBlock value={asset} />
          </div>
        ) : null}
      </Panel>

      <Panel title="2. Activate asset">
        <Button variant="ghost" disabled={!asset} onClick={() => void activateAsset()}>
          Activate
        </Button>
      </Panel>

      <Panel title="3. Request mint">
        <FormRow columns={2}>
          <Field id="tokQty" label="Quantity">
            <input id="tokQty" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
          </Field>
          <Field id="tokRec" label="Recipient ref">
            <input id="tokRec" value={recipient} onChange={(e) => setRecipient(e.target.value)} />
          </Field>
        </FormRow>
        <Button variant="ghost" disabled={!asset || asset.status !== "ACTIVE"} onClick={() => void requestMint()}>
          Request mint
        </Button>
        {mint ? <CodeBlock value={mint} /> : null}
      </Panel>

      <Panel title="4. Execute mint">
        <Button variant="ghost" disabled={!mint} onClick={() => void executeMint()}>
          Execute mint
        </Button>
        {executed ? <CodeBlock value={executed} /> : null}
      </Panel>
    </>
  );
}
