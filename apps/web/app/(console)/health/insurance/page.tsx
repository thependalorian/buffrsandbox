"use client";

import { failureMessage, LoadGate, type LoadState } from "../../../../components/domain";
import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../../lib/api";
import { copy } from "../../../../lib/copy";
import { Button, Callout, DataTable, ErrorBanner, Field, PageHeader, Panel } from "../../../../components/ui";

type Row = Record<string, unknown>;

export default function HealthInsurancePage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [state, setState] = useState<LoadState>("loading");
  const [providers, setProviders] = useState<Row[]>([]);
  const [products, setProducts] = useState<Row[]>([]);
  const [policies, setPolicies] = useState<Row[]>([]);
  const [claims, setClaims] = useState<Row[]>([]);
  const [providerRef, setProviderRef] = useState("");
  const [providerName, setProviderName] = useState("");
  const [productRef, setProductRef] = useState("");
  const [productName, setProductName] = useState("");
  const [policyRef, setPolicyRef] = useState("");
  const [memberRef, setMemberRef] = useState("");
  const [claimRef, setClaimRef] = useState("");
  const [claimPolicyId, setClaimPolicyId] = useState("");
  const [claimId, setClaimId] = useState("");

  const resetMsg = () => {
    setError(null);
    setSuccess(null);
  };

  const load = useCallback(async () => {
    setState("loading");
    setError(null);
    try {
      const [pr, pd, po, cl] = await Promise.all([
        fetchApi("/health/insurance-providers"),
        fetchApi("/health/insurance-products"),
        fetchApi("/health/insurance-policies"),
        fetchApi("/health/insurance-claims"),
      ]);
      if (pr.ok) setProviders(((pr.data as { providers?: Row[] })?.providers) || []);
      if (pd.ok) setProducts(((pd.data as { products?: Row[] })?.products) || []);
      if (po.ok) setPolicies(((po.data as { policies?: Row[] })?.policies) || []);
      if (cl.ok) setClaims(((cl.data as { claims?: Row[] })?.claims) || []);
      setState("ready");
    } catch {
      setError("Insurance services failed to load.");
      setState("failed");
    }
  }, [fetchApi]);

  useEffect(() => {
    void load();
  }, [load]);

  const createProvider = async () => {
    resetMsg();
    const r = await fetchApi("/health/insurance-providers", {
      method: "POST",
      body: JSON.stringify({ provider_ref: providerRef, name: providerName, provider_type_code: "INSURER" }),
    });
    if (r.ok) {
      setSuccess("Provider created.");
      void load();
    } else setError(failureMessage(r));
  };

  const createProduct = async () => {
    resetMsg();
    const r = await fetchApi("/health/insurance-products", {
      method: "POST",
      body: JSON.stringify({ product_ref: productRef, name: productName, product_line_code: "OMP", product_type_code: "LIFE_COVER" }),
    });
    if (r.ok) {
      setSuccess("Product created.");
      void load();
    } else setError(failureMessage(r));
  };

  const createPolicy = async () => {
    resetMsg();
    const r = await fetchApi("/health/insurance-policies", {
      method: "POST",
      body: JSON.stringify({ policy_ref: policyRef, insured_member_ref: memberRef, premium_amount: 100, currency_code: "NAD" }),
    });
    if (r.ok) {
      setSuccess("Policy created.");
      void load();
    } else setError(failureMessage(r));
  };

  const createClaim = async () => {
    resetMsg();
    const r = await fetchApi("/health/insurance-claims", {
      method: "POST",
      body: JSON.stringify({ claim_ref: claimRef, insurance_policy_id: claimPolicyId, claim_type_code: "DEATH", claimed_amount: 100, currency_code: "NAD" }),
    });
    if (r.ok) {
      const d = r.data as { id?: string };
      if (d?.id) setClaimId(d.id);
      setSuccess("Claim created.");
      void load();
    } else setError(failureMessage(r));
  };

  const transitionClaim = async (action: "approve" | "reject" | "pay") => {
    if (!claimId.trim()) return;
    resetMsg();
    const path =
      action === "approve"
        ? `/health/insurance-claims/${encodeURIComponent(claimId.trim())}/approve`
        : action === "reject"
          ? `/health/insurance-claims/${encodeURIComponent(claimId.trim())}/reject`
          : `/health/insurance-claims/${encodeURIComponent(claimId.trim())}/pay`;
    const body =
      action === "approve"
        ? JSON.stringify({ approved_amount: 100 })
        : action === "reject"
          ? JSON.stringify({ rejection_reason_code: "INSUFFICIENT_EVIDENCE" })
          : JSON.stringify({});
    const r = await fetchApi(path, { method: "POST", body });
    if (r.ok) {
      setSuccess(`Claim ${action}ed.`);
      void load();
    } else setError(failureMessage(r));
  };

  const addItem = async () => {
    if (!claimId.trim()) return;
    resetMsg();
    const r = await fetchApi(`/health/insurance-claims/${encodeURIComponent(claimId.trim())}/items`, {
      method: "POST",
      body: JSON.stringify({ item_code: "ITEM-1", description: "synthetic item", amount: 50, currency_code: "NAD" }),
    });
    if (r.ok) setSuccess("Claim item added.");
    else setError(failureMessage(r));
  };

  return (
    <>
      <PageHeader
        title="Insurance simulation"
        description="Synthetic providers, products, policies and claims. Invented data only. No real insurance."
      />
      {error && <ErrorBanner message={error} />}
      {success && <Callout title="Done" tone="ok">{success}</Callout>}
      <Panel title="Create provider">
        <Field id="pr" label="Provider ref">
          <input id="pr" value={providerRef} onChange={(e) => setProviderRef(e.target.value)} />
        </Field>
        <Field id="pn" label="Name">
          <input id="pn" value={providerName} onChange={(e) => setProviderName(e.target.value)} />
        </Field>
        <Button onClick={createProvider} disabled={!providerRef.trim() || !providerName.trim()}>
          Create provider
        </Button>
      </Panel>
      <Panel title="Create product">
        <Field id="pr2" label="Product ref">
          <input id="pr2" value={productRef} onChange={(e) => setProductRef(e.target.value)} />
        </Field>
        <Field id="pnm" label="Name">
          <input id="pnm" value={productName} onChange={(e) => setProductName(e.target.value)} />
        </Field>
        <Button onClick={createProduct} disabled={!productRef.trim() || !productName.trim()}>
          Create product
        </Button>
      </Panel>
      <Panel title="Create policy">
        <Field id="pol" label="Policy ref">
          <input id="pol" value={policyRef} onChange={(e) => setPolicyRef(e.target.value)} />
        </Field>
        <Field id="mem" label="Insured member ref">
          <input id="mem" value={memberRef} onChange={(e) => setMemberRef(e.target.value)} />
        </Field>
        <Button onClick={createPolicy} disabled={!policyRef.trim() || !memberRef.trim()}>
          Create policy
        </Button>
      </Panel>
      <Panel title="Create and work a claim">
        <Field id="cr" label="Claim ref">
          <input id="cr" value={claimRef} onChange={(e) => setClaimRef(e.target.value)} />
        </Field>
        <Field id="cp" label="Policy id">
          <input id="cp" value={claimPolicyId} onChange={(e) => setClaimPolicyId(e.target.value)} />
        </Field>
        <Field id="ci" label="Claim id">
          <input id="ci" value={claimId} onChange={(e) => setClaimId(e.target.value)} />
        </Field>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button onClick={createClaim} disabled={!claimRef.trim() || !claimPolicyId.trim()}>
            Create claim
          </Button>
          <Button onClick={() => transitionClaim("approve")} disabled={!claimId.trim()}>
            Approve
          </Button>
          <Button onClick={() => transitionClaim("reject")} disabled={!claimId.trim()}>
            Reject
          </Button>
          <Button onClick={() => transitionClaim("pay")} disabled={!claimId.trim()}>
            Pay
          </Button>
          <Button variant="ghost" onClick={addItem} disabled={!claimId.trim()}>
            Add item
          </Button>
        </div>
      </Panel>
      <LoadGate state={state} label={copy.workbench.states.loading}>
        <Panel title="Providers">
          <DataTable caption="Providers" columns={["ref", "name", "type", "status"]} rows={providers.map((p) => [String(p.provider_ref ?? ""), String(p.name ?? ""), String(p.provider_type_code ?? ""), String(p.status ?? "")])} />
        </Panel>
        <Panel title="Products">
          <DataTable caption="Products" columns={["ref", "name", "line", "type", "status"]} rows={products.map((p) => [String(p.product_ref ?? ""), String(p.name ?? ""), String(p.product_line_code ?? ""), String(p.product_type_code ?? ""), String(p.status ?? "")])} />
        </Panel>
        <Panel title="Policies">
          <DataTable caption="Policies" columns={["ref", "member", "line", "type", "status"]} rows={policies.map((p) => [String(p.policy_ref ?? ""), String(p.insured_member_ref ?? ""), String(p.product_line_code ?? ""), String(p.product_type_code ?? ""), String(p.status ?? "")])} />
        </Panel>
        <Panel title="Claims">
          <DataTable caption="Claims" columns={["ref", "policy", "type", "status", "claimed", "approved"]} rows={claims.map((c) => [String(c.claim_ref ?? ""), String(c.insurance_policy_id ?? ""), String(c.claim_type_code ?? ""), String(c.claim_status_code ?? ""), String(c.claimed_amount ?? ""), String(c.approved_amount ?? "")])} />
        </Panel>
      </LoadGate>
    </>
  );
}