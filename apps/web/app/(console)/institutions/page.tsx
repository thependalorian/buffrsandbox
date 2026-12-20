"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import { failureMessage, FaultScenarioPicker, type LoadState } from "../../../components/domain";
import {
  Button,
  CodeBlock,
  DataTable,
  EmptyState,
  ErrorBanner,
  Field,
  KpiGrid,
  LoadingState,
  PageHeader,
  Panel,
  StatusBadge,
} from "../../../components/ui";

type Inst = {
  code?: string;
  name?: string;
  pack_slug?: string;
  institution_type?: string;
};

type BankAccount = { id: string; account_number_masked?: string };
type FaultRun = { status: number; body: unknown };

export default function InstitutionsPage() {
  const { fetchApi } = useApi();
  const [faultInstitution, setFaultInstitution] = useState("");
  const [faultAccounts, setFaultAccounts] = useState<BankAccount[]>([]);
  const [faultAccount, setFaultAccount] = useState("");
  const [faultScenario, setFaultScenario] = useState("");
  const [faultRun, setFaultRun] = useState<FaultRun | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [institutions, setInstitutions] = useState<Inst[]>([]);
  const [rails, setRails] = useState<
    Array<string | { code?: string; name?: string }>
  >([]);
  const [search, setSearch] = useState("");
  const [state, setState] = useState<LoadState>("loading");
  const [railsOk, setRailsOk] = useState(false);

  const load = useCallback(async () => {
    const [ir, rr] = await Promise.all([
      fetchApi("/institutions"),
      fetchApi("/institutions/rails"),
    ]);
    if (!ir.ok) {
      setError(failureMessage(ir));
      setInstitutions([]);
      setState("failed");
      return;
    }
    setError(null);
    const data = ir.data as { institutions?: Inst[] };
    setInstitutions(Array.isArray(data.institutions) ? data.institutions : []);
    setState("ready");
    setRailsOk(rr.ok);
    if (rr.ok) {
      const rd = rr.data as {
        rails?: Array<string | { code?: string; name?: string }>;
      };
      setRails(Array.isArray(rd.rails) ? rd.rails : []);
    }
  }, [fetchApi]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setFaultAccounts([]);
    setFaultAccount("");
    if (!faultInstitution) return;
    fetchApi(`/bank/${encodeURIComponent(faultInstitution)}/accounts`).then((r) => {
      const rows = (r.data as { accounts?: BankAccount[] } | null)?.accounts;
      const list = r.ok && Array.isArray(rows) ? rows : [];
      setFaultAccounts(list);
      setFaultAccount(list[0]?.id ?? "");
    });
  }, [fetchApi, faultInstitution]);

  async function runFault() {
    const r = await fetchApi(`/bank/${encodeURIComponent(faultInstitution)}/accounts/${encodeURIComponent(faultAccount)}/balances`, {
      headers: faultScenario ? { "x-fault-scenario": faultScenario } : {},
    });
    setFaultRun({ status: r.status, body: r.data });
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return institutions;
    return institutions.filter(
      (i) =>
        (i.name || "").toLowerCase().includes(q) ||
        (i.code || "").toLowerCase().includes(q) ||
        (i.pack_slug || "").toLowerCase().includes(q),
    );
  }, [institutions, search]);

  return (
    <>
      <PageHeader
        title="Institutions"
        description="Simulated host institutions on synthetic data, by type: banks, the postal bank, and any non-bank hosts (mobile network operators, payment service providers, microfinance institutions, e-money issuers). The type describes the institution, not the product brand."
        actions={
          <Button variant="ghost" onClick={load}>
            Refresh
          </Button>
        }
      />
      {error ? <ErrorBanner message={error} /> : null}

      <KpiGrid
        items={[
          { label: "Institution packs", value: state === "ready" ? institutions.length : copy.workbench.states.notLoaded },
          {
            label: "Institution types",
            value: state === "ready" ? new Set(institutions.map((i) => i.institution_type).filter(Boolean)).size : copy.workbench.states.notLoaded,
            hint: "Distinct types represented",
          },
          { label: "Rails", value: railsOk ? rails.length : copy.workbench.states.notLoaded, hint: "Simulated payment rails" },
        ]}
      />

      <Panel title="Rails">
        <p className="muted">
          {rails.length
            ? rails
                .map((r) => (typeof r === "string" ? r : r.code || r.name))
                .join(" · ")
            : railsOk ? copy.workbench.states.empty : copy.workbench.states.unavailable}
        </p>
      </Panel>

      <Panel title="Fault injection" description="Ask one institution for an account balance and name a fault for that request only. The answer shows exactly what an integration receives.">
        <div className="form-row cols-2">
          <div className="field">
            <label htmlFor="faultInstitution">Institution</label>
            <select id="faultInstitution" value={faultInstitution} onChange={(e) => setFaultInstitution(e.target.value)}>
              <option value="">Choose an institution</option>
              {institutions.filter((i) => i.code).map((i) => (
                <option key={i.code} value={i.code}>{i.name || i.code}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="faultAccount">Account</label>
            <select id="faultAccount" value={faultAccount} onChange={(e) => setFaultAccount(e.target.value)} disabled={faultAccounts.length === 0}>
              {faultAccounts.map((a) => (
                <option key={a.id} value={a.id}>{a.account_number_masked || a.id}</option>
              ))}
            </select>
          </div>
        </div>
        <FaultScenarioPicker id="faultScenario" value={faultScenario} onChange={setFaultScenario} />
        <Button onClick={runFault} disabled={!faultInstitution || !faultAccount}>
          Request the balance
        </Button>
        {faultRun ? (
          <>
            <p><StatusBadge status={faultRun.status >= 200 && faultRun.status < 300 ? "OK" : "FAILED"} /> HTTP {faultRun.status}</p>
            <CodeBlock value={faultRun.body} />
          </>
        ) : null}
      </Panel>

      <Panel
        title="Institution packs"
        description="Search by code, name, or pack slug."
      >
        <div style={{ maxWidth: "20rem", marginBottom: "0.75rem" }}>
          <Field id="instSearch" label="Search" hint="Matches code, name and pack slug.">
            <input
              id="instSearch"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="e.g. FNB, NamPost, retail-bank"
            />
          </Field>
        </div>
        {state === "loading" ? <LoadingState label={copy.workbench.states.loading} /> : null}
        {state === "failed" ? <EmptyState title={copy.workbench.states.unavailableShort} detail={copy.workbench.states.unavailable} /> : null}
        {state !== "ready" ? null : filtered.length === 0 ? (
          <EmptyState
            title={institutions.length === 0 ? "No institutions" : "No matches"}
            detail={institutions.length === 0 ? undefined : "Try a different search term."}
          />
        ) : (
          <DataTable
            caption="Institution packs"
            columns={["Code", "Name", "Pack", "Type"]}
            rows={filtered.map((i) => [
              i.code || "—",
              i.name || "—",
              i.pack_slug || "—",
              i.institution_type ? (
                <StatusBadge key={i.code} status={i.institution_type} />
              ) : (
                "—"
              ),
            ])}
          />
        )}
      </Panel>
    </>
  );
}
