"use client";

import { useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import {
  Button,
  Callout,
  CodeBlock,
  ErrorBanner,
  Field,
  FormRow,
  PageHeader,
  StatusBadge,
  StepPanel,
  Steps,
} from "../../../components/ui";
import { CapabilityClassNote } from "../../../components/CapabilityClassNote";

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
  const [busy, setBusy] = useState<"asset" | "activate" | "mint" | "execute" | null>(null);

  async function createAsset() {
    setError(null);
    setBusy("asset");
    const r = await fetchApi("/tokenisation/assets", {
      method: "POST",
      body: JSON.stringify({
        asset_code: assetCode,
        display_name: displayName,
        currency_code: "NAD",
      }),
    });
    setBusy(null);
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
    setBusy("activate");
    const r = await fetchApi(`/tokenisation/assets/${asset.id}/activate`, { method: "POST" });
    setBusy(null);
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
    setBusy("mint");
    const r = await fetchApi("/tokenisation/mints", {
      method: "POST",
      body: JSON.stringify({
        asset_id: asset.id,
        quantity: Number(quantity),
        recipient_ref: recipient,
      }),
    });
    setBusy(null);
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
    setBusy("execute");
    const r = await fetchApi(`/tokenisation/mints/${mint.id}/execute`, { method: "POST" });
    setBusy(null);
    const data = asRecord(r.data);
    if (!r.ok) {
      setError(String(data.error || r.error || "Mint execute failed"));
      return;
    }
    setExecuted(data);
  }

  return (
    <>
      <PageHeader
        title="Tokenisation sandbox"
        description="Draft an asset, activate it and mint to a recipient. Every step is a row in the sandbox database."
      />
      <CapabilityClassNote code="TOKENISATION_SANDBOX" />
      {error ? <ErrorBanner message={error} /> : null}
      <Callout title={copy.workbench.standIns.tokenTitle} tone="warn">
        {copy.workbench.standIns.tokenBody}
      </Callout>
      <Steps items={["Asset", "Activate", "Mint", "Executed"]} current={step} />

      <StepPanel title="Create asset" index={0} current={step}>
        <FormRow columns={2}>
          <Field id="tokCode" label="Asset code">
            <input id="tokCode" value={assetCode} onChange={(e) => setAssetCode(e.target.value)} />
          </Field>
          <Field id="tokName" label="Display name">
            <input id="tokName" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
          </Field>
        </FormRow>
        <Button onClick={() => void createAsset()} disabled={busy === "asset"}>
          {busy === "asset" ? "Creating…" : "Create asset"}
        </Button>
      </StepPanel>

      <StepPanel title="Activate asset" index={1} current={step} onEdit={() => setStep(1)}>
        {asset ? (
          <div style={{ marginBottom: "1rem" }}>
            <StatusBadge status={String(asset.status || "DRAFT")} />
            <CodeBlock value={asset} />
          </div>
        ) : null}
        <Button disabled={!asset || busy === "activate"} onClick={() => void activateAsset()}>
          {busy === "activate" ? "Activating…" : "Activate"}
        </Button>
      </StepPanel>

      <StepPanel title="Request mint" index={2} current={step} onEdit={() => setStep(2)}>
        <FormRow columns={2}>
          <Field id="tokQty" label="Quantity">
            <input id="tokQty" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
          </Field>
          <Field id="tokRec" label="Recipient ref">
            <input id="tokRec" value={recipient} onChange={(e) => setRecipient(e.target.value)} />
          </Field>
        </FormRow>
        <Button
          disabled={!asset || asset.status !== "ACTIVE" || busy === "mint"}
          onClick={() => void requestMint()}
        >
          {busy === "mint" ? "Requesting…" : "Request mint"}
        </Button>
      </StepPanel>

      <StepPanel title="Execute mint" index={3} current={step} onEdit={() => setStep(3)}>
        {mint ? (
          <div style={{ marginBottom: "1rem" }}>
            <CodeBlock value={mint} />
          </div>
        ) : null}
        <Button disabled={!mint || busy === "execute"} onClick={() => void executeMint()}>
          {busy === "execute" ? "Executing…" : "Execute mint"}
        </Button>
        {executed ? (
          <div style={{ marginTop: "1rem" }}>
            <CodeBlock value={executed} />
          </div>
        ) : null}
      </StepPanel>
    </>
  );
}
