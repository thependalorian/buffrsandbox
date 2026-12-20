"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import {
  Button,
  Callout,
  CodeBlock,
  ErrorBanner,
  Field,
  FormRow,
  Modal,
  PageHeader,
  PaymentState,
  StatusBadge,
  StepPanel,
  Steps,
} from "../../../components/ui";

function asRecord(data: unknown): Record<string, unknown> {
  return data && typeof data === "object" ? (data as Record<string, unknown>) : {};
}

export default function NamqrPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [amount, setAmount] = useState("12.50");
  const [payeeName, setPayeeName] = useState("Buffr Sandbox Merchant");
  const [institution, setInstitution] = useState("FNB");
  const [accountId, setAccountId] = useState("");
  const [payload, setPayload] = useState<Record<string, unknown> | null>(null);
  const [trust, setTrust] = useState<Record<string, unknown> | null>(null);
  const [txn, setTxn] = useState<Record<string, unknown> | null>(null);
  const [accounts, setAccounts] = useState<
    Array<{ id?: string; account_number_masked?: string; currency_code?: string }>
  >([]);
  const [inspectOpen, setInspectOpen] = useState(false);
  const [signed, setSigned] = useState(true);
  const [busy, setBusy] = useState<"payload" | "trust" | "orchestrate" | null>(null);

  const loadAccounts = useCallback(async () => {
    const r = await fetchApi(`/bank/${institution}/accounts`);
    const data = asRecord(r.data);
    const list =
      (data.accounts as Array<{
        id?: string;
        account_number_masked?: string;
        currency_code?: string;
      }>) || [];
    setAccounts(list);
    setAccountId((prev) => prev || (list[0]?.id ? String(list[0].id) : ""));
  }, [fetchApi, institution]);

  useEffect(() => {
    void loadAccounts();
  }, [loadAccounts]);

  async function generatePayload() {
    setError(null);
    setBusy("payload");
    const r = await fetchApi("/namqr/payloads", {
      method: "POST",
      body: JSON.stringify({
        amount,
        currency_code: "NAD",
        payee_name: payeeName,
        payee_city: "Windhoek",
        signed,
      }),
    });
    setBusy(null);
    const data = asRecord(r.data);
    if (!r.ok) {
      setError(String(data.error || r.error || copy.gatewayDown));
      return;
    }
    setPayload(data);
    setTrust(null);
    setTxn(null);
    setStep(1);
  }

  async function runTrust() {
    setError(null);
    if (!payload?.id) {
      setError("Generate a payload first");
      return;
    }
    setBusy("trust");
    const r = await fetchApi("/namqr/trust-checks", {
      method: "POST",
      body: JSON.stringify({
        payload_id: payload.id,
        merchant_ref: payeeName,
        amount: Number(amount),
        currency_code: "NAD",
        presentment_code: "PAYEE_PRESENTED",
        qr_mode_code: signed ? "SIGNED" : "STATIC",
        require_signature: signed,
      }),
    });
    setBusy(null);
    const data = asRecord(r.data);
    if (!r.ok) {
      setError(String(data.error || r.error || "Trust check failed"));
      return;
    }
    setTrust(data);
    setTxn(null);
    setStep(2);
  }

  async function orchestrate() {
    setError(null);
    if (!trust?.id || String(trust.status) !== "PASSED") {
      setError("Trust check must be PASSED before orchestration");
      return;
    }
    if (!accountId) {
      setError("Select a bank account for the debit leg");
      return;
    }
    setBusy("orchestrate");
    const r = await fetchApi("/namqr/transactions", {
      method: "POST",
      body: JSON.stringify({
        trust_check_id: trust.id,
        account_id: accountId,
        institution_code: institution,
        amount: Number(amount),
        currency_code: "NAD",
        payload_id: payload?.id,
      }),
    });
    setBusy(null);
    const data = asRecord(r.data);
    setTxn(data);
    if (!r.ok || data.error) {
      setError(String(data.error || r.error || "Orchestration failed"));
      return;
    }
  }

  return (
    <>
      <PageHeader
        title="NAMQR"
        description="Payee-presented sandbox quick response code: build payload, run checksum and signature checks, trust gate, then debit through the bank simulator."
      />
      {error ? <ErrorBanner message={error} /> : null}

      <Callout title="NAMQR Code Standards (sandbox)" tone="info">
        Trust gate before payment: structure, checksum, signature when signed. Bank debit
        goes through the bank simulator service. Not the live Bank of Namibia national
        operator.
      </Callout>

      <Steps
        items={["Payload", "Trust check", "Orchestrate", "Posted"]}
        current={step}
      />

      <StepPanel title="Generate payload" index={0} current={step}>
        <p className="panel-desc" style={{ marginTop: 0 }}>Minimal static merchant-presented payload</p>
        <FormRow columns={2}>
          <Field id="namqrAmt" label="Amount (NAD)">
            <input
              id="namqrAmt"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </Field>
          <Field id="namqrPayee" label="Payee name">
            <input
              id="namqrPayee"
              value={payeeName}
              onChange={(e) => setPayeeName(e.target.value)}
            />
          </Field>
        </FormRow>
        <label className="checkbox-row">
          <input type="checkbox" checked={signed} onChange={(e) => setSigned(e.target.checked)} />
          Signed payload (digital signature)
        </label>
        <Button onClick={() => void generatePayload()} disabled={busy === "payload"}>
          {busy === "payload" ? "Generating…" : "Generate payload"}
        </Button>
      </StepPanel>

      <StepPanel title="Trust check" index={1} current={step} onEdit={() => setStep(1)}>
        <p className="panel-desc" style={{ marginTop: 0 }}>Structure, checksum, and signature when signed</p>
        {payload ? (
          <div style={{ marginBottom: "1rem" }}>
            <StatusBadge status={String(payload.status || "GENERATED")} />
            <p className="muted">id {String(payload.id)}</p>
            <Button variant="ghost" onClick={() => setInspectOpen(true)}>
              Inspect payload format
            </Button>
            <CodeBlock value={payload.tlv_payload || payload} />
          </div>
        ) : null}
        <Button
          disabled={!payload || busy === "trust"}
          onClick={() => void runTrust()}
        >
          {busy === "trust" ? "Checking…" : "Run trust-check"}
        </Button>
        {trust ? (
          <div style={{ marginTop: "1rem" }}>
            <StatusBadge status={String(trust.status || "UNKNOWN")} />
            <p className="muted">{String(trust.note || "")}</p>
            <CodeBlock value={trust.checks || trust} />
          </div>
        ) : null}
      </StepPanel>

      <StepPanel title="Orchestrate" index={2} current={step} onEdit={() => setStep(2)}>
        <p className="panel-desc" style={{ marginTop: 0 }}>Records the NAMQR transaction, then posts the bank debit</p>
        <FormRow columns={2}>
          <Field id="namqrInst" label="Institution">
            <select
              id="namqrInst"
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
            >
              {["FNB", "SB", "BW", "NED", "NAMPOST"].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Field>
          <Field id="namqrAcc" label="Account">
            <select
              id="namqrAcc"
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
            >
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.account_number_masked || a.id} {a.currency_code || ""}
                </option>
              ))}
            </select>
          </Field>
        </FormRow>
        <Button
          disabled={!trust || String(trust.status) !== "PASSED" || busy === "orchestrate"}
          onClick={() => void orchestrate()}
        >
          {busy === "orchestrate" ? "Orchestrating…" : "Orchestrate debit"}
        </Button>
        {txn ? (
          <div style={{ marginTop: "1rem" }}>
            <PaymentState
              label={String(txn.status || "UNKNOWN")}
              explanation="NAMQR debit orchestration result for this sandbox payload."
            />
            <CodeBlock value={txn} />
          </div>
        ) : null}
      </StepPanel>

      <Modal
        open={inspectOpen}
        title="NAMQR payload"
        onClose={() => setInspectOpen(false)}
      >
        <CodeBlock value={payload} />
      </Modal>
    </>
  );
}
