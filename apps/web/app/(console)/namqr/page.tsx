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
  Panel,
  StatusBadge,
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
    const data = asRecord(r.data);
    setTxn(data);
    if (!r.ok || data.error) {
      setError(String(data.error || r.error || "Orchestration failed"));
      return;
    }
    setStep(3);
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

      <Panel title="1. Generate payload" description="Minimal static merchant-presented payload">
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
        <Button onClick={() => void generatePayload()}>Generate payload</Button>
        {payload ? (
          <div style={{ marginTop: "1rem" }}>
            <StatusBadge status={String(payload.status || "GENERATED")} />
            <p className="muted">id {String(payload.id)}</p>
            <Button variant="ghost" onClick={() => setInspectOpen(true)}>
              Inspect payload format
            </Button>
            <CodeBlock value={payload.tlv_payload || payload} />
          </div>
        ) : null}
      </Panel>

      <Panel title="2. Trust check" description="Structure, checksum, and signature when signed">
        <Button
          variant="ghost"
          disabled={!payload}
          onClick={() => void runTrust()}
        >
          Run trust-check
        </Button>
        {trust ? (
          <div style={{ marginTop: "1rem" }}>
            <StatusBadge status={String(trust.status || "UNKNOWN")} />
            <p className="muted">{String(trust.note || "")}</p>
            <CodeBlock value={trust.checks || trust} />
          </div>
        ) : null}
      </Panel>

      <Panel
        title="3. Orchestrate"
        description="Records the NAMQR transaction, then posts the bank debit"
      >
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
          disabled={!trust || String(trust.status) !== "PASSED"}
          onClick={() => void orchestrate()}
        >
          Orchestrate debit
        </Button>
        {txn ? (
          <div style={{ marginTop: "1rem" }}>
            <StatusBadge status={String(txn.status || "UNKNOWN")} />
            <CodeBlock value={txn} />
          </div>
        ) : null}
      </Panel>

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
