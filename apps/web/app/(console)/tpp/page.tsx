"use client";

import { useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import {
  Button,
  Callout,
  DataTable,
  EmptyState,
  ErrorBanner,
  PageHeader,
  Panel,
  StatusBadge,
  StepPanel,
  Tabs,
} from "../../../components/ui";

type TppTab = "ais" | "cof" | "cop" | "pis";

const REDIRECT = "http://localhost:3100/tpp";
/** The published demo client of the sandbox; its secret is public by design. */
const DEMO_SECRET = "sandbox_secret_demo_123";
const ALL_SCOPES =
  "banking:accounts.basic.read banking:payments.write banking:payments.read sandbox:funds.confirm sandbox:payee.verify";

const INSTITUTIONS = [
  { code: "FNB", label: "FNB Namibia" },
  { code: "SB", label: "Standard Bank" },
  { code: "BW", label: "Bank Windhoek" },
  { code: "NED", label: "Nedbank" },
  { code: "NAMPOST", label: "NamPost" },
] as const;

async function makePkce() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const verifier = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(
    "",
  );
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(verifier),
  );
  const challenge = btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
  return { verifier, challenge };
}

export default function TppPage() {
  const { fetchApi, apiBase } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [client, setClient] = useState<Record<string, unknown> | null>(null);
  const [consent, setConsent] = useState<Record<string, unknown> | null>(null);
  const [verifier, setVerifier] = useState<string | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [accounts, setAccounts] = useState<Array<Record<string, unknown>>>([]);
  const [balances, setBalances] = useState<Array<Record<string, unknown>>>([]);
  const [transactions, setTransactions] = useState<
    Array<Record<string, unknown>>
  >([]);
  const [beneficiaries, setBeneficiaries] = useState<
    Array<Record<string, unknown>>
  >([]);
  const [cofResult, setCofResult] = useState<Record<string, unknown> | null>(
    null,
  );
  const [copResult, setCopResult] = useState<Record<string, unknown> | null>(
    null,
  );
  const [payment, setPayment] = useState<Record<string, unknown> | null>(null);
  const [quote, setQuote] = useState<Record<string, unknown> | null>(null);
  const [institution, setInstitution] = useState("FNB");
  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [cofAmount, setCofAmount] = useState("100.00");
  const [payeeName, setPayeeName] = useState("");
  const [pisAmount, setPisAmount] = useState("50.00");
  const [creditorName, setCreditorName] = useState("Sandbox Payee");
  const [paymentType, setPaymentType] = useState("EnCR");
  const [tppTab, setTppTab] = useState<TppTab>("ais");

  function authHeaders(): HeadersInit {
    return accessToken ? { authorization: `Bearer ${accessToken}` } : {};
  }

  /** Calls a client endpoint with the third party's own credentials. Not fetchApi: a refused client is not an expired console session. */
  async function callClient(path: string, init: { method?: string; headers?: Record<string, string>; body?: unknown }) {
    try {
      const res = await fetch(`${apiBase}${path}`, {
        method: init.method || "POST",
        headers: { "content-type": "application/json", ...(init.headers || {}) },
        body: init.body === undefined ? undefined : JSON.stringify(init.body),
        cache: "no-store",
      });
      const text = await res.text();
      let data: Record<string, unknown> = {};
      try { data = text ? JSON.parse(text) : {}; } catch { data = {}; }
      const reason = String(data.error_description || data.error || "").replace(/_/g, " ");
      return { ok: res.ok, status: res.status, data, error: res.ok ? undefined : reason || `Request failed (HTTP ${res.status}).` };
    } catch {
      return { ok: false, status: 0, data: {} as Record<string, unknown>, error: copy.gatewayDown };
    }
  }

  const basic = () => ({ authorization: `Basic ${btoa(`${client?.client_id}:${client?.client_secret}`)}` });

  function useDemoClient() {
    setError(null);
    setClient({ client_id: "sandbox_client_demo", client_secret: DEMO_SECRET, status: "ACTIVE" });
    setAccessToken(null);
    setConsent(null);
    setNote("Using the published demo client. It is active, so you can run the whole flow.");
  }

  async function register() {
    setError(null);
    const r = await fetchApi("/ob/register", {
      method: "POST",
      body: JSON.stringify({
        client_name: "Demo third party provider",
        redirect_uris: [REDIRECT],
        scope: ALL_SCOPES,
      }),
    });
    if (!r.ok) {
      setError(r.error || copy.gatewayDown);
      return;
    }
    setClient(r.data as Record<string, unknown>);
    setAccessToken(null);
    setConsent(null);
    setNote("Client registered and pending. A platform administrator activates it; until then token calls are refused. Use the demo client to try the flow now.");
  }

  async function startConsent() {
    setError(null);
    if (!client?.client_id || !client?.client_secret) {
      setError("Use the demo client or register one first");
      return;
    }
    const pkce = await makePkce();
    setVerifier(pkce.verifier);
    const par = await callClient("/ob/par", {
      headers: basic(),
      body: { redirect_uri: REDIRECT, code_challenge: pkce.challenge, code_challenge_method: "S256", scope: ALL_SCOPES, state: crypto.randomUUID() },
    });
    if (!par.ok) {
      setError(par.error || "Pushed authorization request failed");
      return;
    }
    const requestUri = par.data.request_uri as string | undefined;
    if (!requestUri) {
      setError("The server returned no request_uri");
      return;
    }
    const auth = await callClient(
      `/ob/authorize?request_uri=${encodeURIComponent(requestUri)}&institution_code=${encodeURIComponent(institution)}`,
      { method: "GET" },
    );
    if (!auth.ok) {
      setError(auth.error || "Authorize start failed");
      return;
    }
    setConsent({
      id: auth.data.consent_id,
      status: auth.data.status,
      institution_code: auth.data.institution_code,
      scopes: auth.data.scopes,
    });
    setNote(`Consent ${String(auth.data.consent_id)} is waiting for the customer to approve.`);
  }

  /** The customer's step (signed in, with a simulated push approval), then the third party exchanges the code. */
  async function authorizeConsent() {
    if (!consent?.id || !verifier) return;
    const r = await fetchApi(`/ob/consents/${consent.id}/authorize`, {
      method: "POST",
      body: JSON.stringify({ sca: { method: "SIMULATED_PUSH", approve: true } }),
    });
    if (!r.ok) {
      setError(r.error || "Approval failed");
      return;
    }
    const data = r.data as { consent_id?: string; status?: string; code?: string };
    setConsent({ ...consent, status: data.status || "AUTHORIZED" });
    if (!data.code) {
      setError("Approval returned no code");
      return;
    }
    const tok = await callClient("/ob/token", {
      headers: basic(),
      body: { grant_type: "authorization_code", code: data.code, code_verifier: verifier, redirect_uri: REDIRECT },
    });
    if (!tok.ok) {
      setError(tok.error || "Token exchange failed");
      return;
    }
    setAccessToken((tok.data.access_token as string) || null);
    setNote(`Token issued for 15 minutes. Scope: ${String(tok.data.scope || ALL_SCOPES)}`);
  }

  async function aisAccounts() {
    const r = await fetchApi("/ais/accounts", { headers: authHeaders() });
    if (!r.ok) {
      setError(r.error || copy.gatewayDown);
      return;
    }
    const data = r.data as { accounts?: Array<Record<string, unknown>> };
    const list = Array.isArray(data.accounts) ? data.accounts : [];
    setAccounts(list);
    if (list[0]?.id && !selectedAccountId) {
      setSelectedAccountId(String(list[0].id));
    }
  }

  async function aisBalances() {
    if (!selectedAccountId) {
      setError("Select an account first");
      return;
    }
    const r = await fetchApi(`/ais/accounts/${selectedAccountId}/balances`, {
      headers: authHeaders(),
    });
    if (!r.ok) {
      setError(r.error || "Balance fetch failed");
      return;
    }
    const data = r.data as { balances?: Array<Record<string, unknown>> };
    setBalances(Array.isArray(data.balances) ? data.balances : []);
  }

  async function aisTxns() {
    if (!selectedAccountId) {
      setError("Select an account first");
      return;
    }
    const r = await fetchApi(`/ais/accounts/${selectedAccountId}/transactions`, {
      headers: authHeaders(),
    });
    if (!r.ok) {
      setError(r.error || "Transactions fetch failed");
      return;
    }
    const data = r.data as { transactions?: Array<Record<string, unknown>> };
    setTransactions(Array.isArray(data.transactions) ? data.transactions : []);
  }

  async function runCof() {
    if (!selectedAccountId) {
      setError("Select an account first");
      return;
    }
    const r = await fetchApi("/cof/confirmations", {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({
        account_id: selectedAccountId,
        amount: Number(cofAmount),
        currency_code: "NAD",
      }),
    });
    if (!r.ok) {
      setError(r.error || "Confirmation of funds failed");
      return;
    }
    setCofResult(r.data as Record<string, unknown>);
  }

  async function runCop() {
    if (!selectedAccountId) {
      setError("Select an account first");
      return;
    }
    const name = payeeName.trim() || creditorName.trim();
    if (!name) {
      setError("Enter a payee name to verify");
      return;
    }
    const r = await fetchApi("/cop/verifications", {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({
        account_id: selectedAccountId,
        payee_name: name,
      }),
    });
    if (!r.ok) {
      setError(r.error || "Confirmation of payee failed");
      return;
    }
    setCopResult(r.data as Record<string, unknown>);
  }

  async function loadBeneficiaries() {
    const r = await fetchApi("/pis/beneficiaries", { headers: authHeaders() });
    if (!r.ok) {
      setError(r.error || "Beneficiaries failed");
      return;
    }
    const data = r.data as { beneficiaries?: Array<Record<string, unknown>> };
    setBeneficiaries(Array.isArray(data.beneficiaries) ? data.beneficiaries : []);
  }

  async function createQuote() {
    if (!selectedAccountId) {
      setError("Select an account first");
      return;
    }
    setError(null);
    const r = await fetchApi("/pis/quotes", {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({
        account_id: selectedAccountId,
        amount: Number(pisAmount),
        currency_code: "NAD",
        creditor_name: creditorName,
        payment_type: paymentType,
      }),
    });
    if (!r.ok) {
      setError(r.error || "Quote failed");
      return;
    }
    setQuote(r.data as Record<string, unknown>);
    setPayment(null);
  }

  async function makePayment() {
    if (!selectedAccountId) {
      setError("Select an account first");
      return;
    }
    if (!quote?.quote_id) {
      setError("Create a quote first (quote_id required)");
      return;
    }
    setError(null);
    const r = await fetchApi("/pis/payments", {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({
        quote_id: quote.quote_id,
        account_id: selectedAccountId,
        amount: Number(pisAmount),
        currency_code: "NAD",
        creditor_name: creditorName,
        payment_type: paymentType,
      }),
    });
    if (!r.ok) {
      setError(r.error || "Payment initiation failed");
      return;
    }
    setPayment(r.data as Record<string, unknown>);
  }

  async function refreshPaymentStatus() {
    if (!payment?.payment_id) return;
    const r = await fetchApi(`/pis/payments/${payment.payment_id}`, {
      headers: authHeaders(),
    });
    if (!r.ok) {
      setError(r.error || "Payment status failed");
      return;
    }
    setPayment(r.data as Record<string, unknown>);
  }

  const registrationStep = accessToken ? 1 : 0;

  return (
    <>
      <PageHeader
        title="Third party provider / Open banking"
        description="Simulated open banking rails on synthetic data: consent, then account information, confirmation of funds, confirmation of payee and payment initiation."
      />
      <Callout title={copy.workbench.rails.simulationTitle}>{copy.workbench.rails.simulationBody}</Callout>
      <Callout title={copy.workbench.rails.statesTitle}>{copy.workbench.rails.statesBody}</Callout>
      {error ? <ErrorBanner message={error} /> : null}
      {note ? <p className="muted">{note}</p> : null}

      <StepPanel title="Register + consent" index={0} current={registrationStep}>
        <p className="panel-desc" style={{ marginTop: 0 }}>oidc-service (oauth / consent)</p>
        <div className="field" style={{ marginBottom: "0.75rem" }}>
          <label htmlFor="inst">Institution</label>
          <select
            id="inst"
            value={institution}
            onChange={(e) => setInstitution(e.target.value)}
          >
            {INSTITUTIONS.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
        <div className="page-header-actions">
          <Button onClick={useDemoClient}>Use the demo client</Button>
          <Button variant="ghost" onClick={register}>Register a new client</Button>
          <Button onClick={startConsent} disabled={!client?.client_id}>
            Start consent (PAR)
          </Button>
          <Button
            variant="ghost"
            onClick={authorizeConsent}
            disabled={!consent?.id || !verifier}
          >
            Customer approves, then token
          </Button>
        </div>
        {client ? (
          <p className="muted" style={{ marginTop: "0.75rem" }}>
            client_id: {String(client.client_id)}{" "}
            <StatusBadge status={String(client.status || "PENDING")} />
          </p>
        ) : null}
        {consent ? (
          <p className="muted">
            consent: {String(consent.id)}{" "}
            <StatusBadge status={String(consent.status || "UNKNOWN")} />
            {accessToken ? " · token ready" : ""}
          </p>
        ) : (
          <EmptyState title="No consent yet" detail="Choose a client, then start the pushed authorization request." />
        )}
      </StepPanel>

      {accessToken ? (
        <Panel title="Account services" description="Independent capabilities, available once authorized. Use them in any order.">
          <Tabs
            value={tppTab}
            onChange={(id) => setTppTab(id as TppTab)}
            items={[
              { id: "ais", label: "Account information" },
              { id: "cof", label: "Confirmation of funds" },
              { id: "cop", label: "Confirmation of payee" },
              { id: "pis", label: "Payment initiation" },
            ]}
          />
          <div style={{ marginTop: "1rem" }}>
      {tppTab === "ais" ? (
        <div className="page-header-actions">
          <Button onClick={aisAccounts} disabled={!accessToken}>
            List accounts
          </Button>
          <Button
            variant="ghost"
            onClick={aisBalances}
            disabled={!accessToken || !selectedAccountId}
          >
            Balances
          </Button>
          <Button
            variant="ghost"
            onClick={aisTxns}
            disabled={!accessToken || !selectedAccountId}
          >
            Transactions
          </Button>
        </div>
      ) : null}
      {tppTab === "ais" ? (
        <>
        {accounts.length > 0 ? (
          <div className="field" style={{ marginTop: "0.75rem" }}>
            <label htmlFor="acct">Account</label>
            <select
              id="acct"
              value={selectedAccountId}
              onChange={(e) => setSelectedAccountId(e.target.value)}
            >
              {accounts.map((a) => (
                <option key={String(a.id)} value={String(a.id)}>
                  {String(a.account_number_masked || a.id)} ({String(a.balance ?? "—")}{" "}
                  {String(a.currency_code || "NAD")})
                </option>
              ))}
            </select>
          </div>
        ) : null}
        <div style={{ marginTop: "0.75rem" }}>
          {accounts.length === 0 ? (
            <EmptyState title="No accounts loaded" />
          ) : (
            <DataTable
              columns={["ID", "Masked", "Type", "Balance"]}
              rows={accounts.map((a) => [
                String(a.id).slice(0, 8),
                String(a.account_number_masked || "—"),
                String(a.account_type || "—"),
                String(a.balance ?? "—"),
              ])}
            />
          )}
        </div>
        {balances.length > 0 ? (
          <DataTable
            columns={["Type", "Amount", "Currency"]}
            rows={balances.map((b) => [
              String(b.type),
              String(b.amount),
              String(b.currency_code || "NAD"),
            ])}
          />
        ) : null}
        {transactions.length > 0 ? (
          <DataTable
            columns={["Amount", "Dir", "Status", "Description"]}
            rows={transactions.slice(0, 10).map((t) => [
              String(t.amount),
              String(t.direction),
              String(t.status),
              String(t.description || "—").slice(0, 40),
            ])}
          />
        ) : null}
        </>
      ) : null}

      {tppTab === "cof" ? (
        <>
        <p className="panel-desc" style={{ marginTop: 0 }}>Balance available check</p>
        <div className="field" style={{ marginBottom: "0.75rem" }}>
          <label htmlFor="cofAmt">Amount (NAD)</label>
          <input
            id="cofAmt"
            value={cofAmount}
            onChange={(e) => setCofAmount(e.target.value)}
          />
        </div>
        <Button
          onClick={runCof}
          disabled={!accessToken || !selectedAccountId}
        >
          Confirm funds
        </Button>
        {cofResult ? (
          <p className="muted" style={{ marginTop: "0.75rem" }}>
            {String(cofResult.result)}: {String(cofResult.amount)}{" "}
            {String(cofResult.currency_code || "NAD")}
          </p>
        ) : null}
        </>
      ) : null}

      {tppTab === "cop" ? (
        <>
        <p className="panel-desc" style={{ marginTop: 0 }}>Does the name match the account?</p>
        <div className="field" style={{ marginBottom: "0.75rem" }}>
          <label htmlFor="payee">Payee name to verify</label>
          <input
            id="payee"
            value={payeeName}
            onChange={(e) => setPayeeName(e.target.value)}
            placeholder="Leave blank to use creditor name from payment initiation"
          />
        </div>
        <Button
          onClick={runCop}
          disabled={!accessToken || !selectedAccountId}
        >
          Verify payee
        </Button>
        {copResult ? (
          <p className="muted" style={{ marginTop: "0.75rem" }}>
            {String(copResult.result)}
            {copResult.suggested_name
              ? ` · suggested: ${String(copResult.suggested_name)}`
              : ""}
          </p>
        ) : null}
        </>
      ) : null}

      {tppTab === "pis" ? (
        <>
        <p className="panel-desc" style={{ marginTop: 0 }}>Quote fee and policy version, then confirm with quote identifier</p>
        <div className="page-header-actions" style={{ marginBottom: "0.75rem" }}>
          <Button onClick={loadBeneficiaries} disabled={!accessToken}>
            List beneficiaries
          </Button>
        </div>
        <div className="field" style={{ marginBottom: "0.5rem" }}>
          <label htmlFor="creditor">Creditor name</label>
          <input
            id="creditor"
            value={creditorName}
            onChange={(e) => setCreditorName(e.target.value)}
          />
        </div>
        <div className="field" style={{ marginBottom: "0.5rem" }}>
          <label htmlFor="pisAmt">Amount (NAD)</label>
          <input
            id="pisAmt"
            value={pisAmount}
            onChange={(e) => {
              setPisAmount(e.target.value);
              setQuote(null);
            }}
          />
        </div>
        <div className="field" style={{ marginBottom: "0.75rem" }}>
          <label htmlFor="ptype">Payment type</label>
          <select
            id="ptype"
            value={paymentType}
            onChange={(e) => {
              setPaymentType(e.target.value);
              setQuote(null);
            }}
          >
            {["ON_US", "EnCR", "EnDo", "INSTANT", "NRTC", "CARD"].map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <div className="page-header-actions">
          <Button
            onClick={createQuote}
            disabled={!accessToken || !selectedAccountId}
          >
            Get quote
          </Button>
          <Button
            onClick={makePayment}
            disabled={!accessToken || !selectedAccountId || !quote?.quote_id}
          >
            Confirm payment
          </Button>
          <Button
            variant="ghost"
            onClick={refreshPaymentStatus}
            disabled={!payment?.payment_id}
          >
            Get status
          </Button>
        </div>
        {quote ? (
          <p className="muted" style={{ marginTop: "0.75rem" }}>
            Quote {String(quote.quote_id)}{" "}
            <StatusBadge status={String(quote.status || "PRESENTED")} />
            {quote.fee_amount != null
              ? ` · fee ${String(quote.fee_amount)} NAD`
              : ""}
            {quote.expires_at
              ? ` · expires ${String(quote.expires_at)}`
              : ""}
          </p>
        ) : null}
        {beneficiaries.length > 0 ? (
          <div style={{ marginTop: "0.75rem" }}>
            <DataTable
              columns={["Name", "Masked account"]}
              rows={beneficiaries.slice(0, 8).map((b) => [
                String(b.name),
                String(b.account_number_masked || "—"),
              ])}
            />
          </div>
        ) : null}
        {payment ? (
          <p className="muted" style={{ marginTop: "0.75rem" }}>
            {String(payment.payment_id || "—")}{" "}
            <StatusBadge status={String(payment.status || "UNKNOWN")} />
            {payment.balance_after != null
              ? ` · balance after ${String(payment.balance_after)}`
              : ""}
          </p>
        ) : null}
        </>
      ) : null}
          </div>
        </Panel>
      ) : null}
    </>
  );
}
