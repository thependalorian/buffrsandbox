"use client";

import { failureMessage, LoadGate, type LoadState } from "../../../../components/domain";
import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../../lib/api";
import { copy } from "../../../../lib/copy";
import { Button, Callout, DataTable, ErrorBanner, Field, PageHeader, Panel } from "../../../../components/ui";

type Row = Record<string, unknown>;

export default function HealthInvestmentPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [state, setState] = useState<LoadState>("loading");
  const [products, setProducts] = useState<Row[]>([]);
  const [funds, setFunds] = useState<Row[]>([]);
  const [accounts, setAccounts] = useState<Row[]>([]);
  const [productRef, setProductRef] = useState("");
  const [productName, setProductName] = useState("");
  const [fundRef, setFundRef] = useState("");
  const [fundName, setFundName] = useState("");
  const [accountRef, setAccountRef] = useState("");
  const [memberRef, setMemberRef] = useState("");

  const resetMsg = () => {
    setError(null);
    setSuccess(null);
  };

  const load = useCallback(async () => {
    setState("loading");
    setError(null);
    try {
      const [p, f, a] = await Promise.all([
        fetchApi("/health/investment-products"),
        fetchApi("/health/retirement-funds"),
        fetchApi("/health/investment-accounts"),
      ]);
      if (p.ok) setProducts(((p.data as { products?: Row[] })?.products) || []);
      if (f.ok) setFunds(((f.data as { funds?: Row[] })?.funds) || []);
      if (a.ok) setAccounts(((a.data as { accounts?: Row[] })?.accounts) || []);
      setState("ready");
    } catch {
      setError("Investment service failed to load.");
      setState("failed");
    }
  }, [fetchApi]);

  useEffect(() => {
    void load();
  }, [load]);

  const createProduct = async () => {
    resetMsg();
    const r = await fetchApi("/health/investment-products", {
      method: "POST",
      body: JSON.stringify({ product_ref: productRef, name: productName, product_type_code: "UNIT_TRUST", currency_code: "NAD" }),
    });
    if (r.ok) {
      setSuccess("Product created.");
      void load();
    } else setError(failureMessage(r));
  };

  const createFund = async () => {
    resetMsg();
    const r = await fetchApi("/health/retirement-funds", {
      method: "POST",
      body: JSON.stringify({ fund_ref: fundRef, name: fundName, fund_type_code: "DEFINED_CONTRIBUTION", currency_code: "NAD" }),
    });
    if (r.ok) {
      setSuccess("Fund created.");
      void load();
    } else setError(failureMessage(r));
  };

  const createAccount = async () => {
    resetMsg();
    const r = await fetchApi("/health/investment-accounts", {
      method: "POST",
      body: JSON.stringify({ account_ref: accountRef, member_ref: memberRef, currency_code: "NAD" }),
    });
    if (r.ok) {
      setSuccess("Account created.");
      void load();
    } else setError(failureMessage(r));
  };

  return (
    <>
      <PageHeader title="Investment and retirement simulation" description="Synthetic products, funds and accounts. Invented data only." />
      {error && <ErrorBanner message={error} />}
      {success && <Callout title="Done" tone="ok">{success}</Callout>}
      <Panel title="Create product">
        <Field id="pr" label="Product ref">
          <input id="pr" value={productRef} onChange={(e) => setProductRef(e.target.value)} />
        </Field>
        <Field id="pn" label="Name">
          <input id="pn" value={productName} onChange={(e) => setProductName(e.target.value)} />
        </Field>
        <Button onClick={createProduct} disabled={!productRef.trim() || !productName.trim()}>
          Create product
        </Button>
      </Panel>
      <Panel title="Create fund">
        <Field id="fr" label="Fund ref">
          <input id="fr" value={fundRef} onChange={(e) => setFundRef(e.target.value)} />
        </Field>
        <Field id="fn" label="Name">
          <input id="fn" value={fundName} onChange={(e) => setFundName(e.target.value)} />
        </Field>
        <Button onClick={createFund} disabled={!fundRef.trim() || !fundName.trim()}>
          Create fund
        </Button>
      </Panel>
      <Panel title="Create account">
        <Field id="ar" label="Account ref">
          <input id="ar" value={accountRef} onChange={(e) => setAccountRef(e.target.value)} />
        </Field>
        <Field id="mr" label="Member ref">
          <input id="mr" value={memberRef} onChange={(e) => setMemberRef(e.target.value)} />
        </Field>
        <Button onClick={createAccount} disabled={!accountRef.trim() || !memberRef.trim()}>
          Create account
        </Button>
      </Panel>
      <LoadGate state={state} label={copy.workbench.states.loading}>
        <Panel title="Products">
          <DataTable caption="Products" columns={["ref", "name", "type", "risk", "status"]} rows={products.map((p) => [String(p.product_ref ?? ""), String(p.name ?? ""), String(p.product_type_code ?? ""), String(p.risk_profile_code ?? ""), String(p.status ?? "")])} />
        </Panel>
        <Panel title="Funds">
          <DataTable caption="Funds" columns={["ref", "name", "type", "status"]} rows={funds.map((f) => [String(f.fund_ref ?? ""), String(f.name ?? ""), String(f.fund_type_code ?? ""), String(f.status ?? "")])} />
        </Panel>
        <Panel title="Accounts">
          <DataTable caption="Accounts" columns={["ref", "member", "balance", "currency", "status"]} rows={accounts.map((a) => [String(a.account_ref ?? ""), String(a.member_ref ?? ""), String(a.balance_amount ?? ""), String(a.currency_code ?? ""), String(a.status ?? "")])} />
        </Panel>
      </LoadGate>
    </>
  );
}