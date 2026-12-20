"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import { Callout, DataTable, EmptyState, ErrorBanner, KpiGrid, LoadingState, PageHeader } from "../../../components/ui";

// Accounts are reference data, so the table shape applies (docs/DESIGN_SYSTEM.md Section 5).
// Load states stay distinct: loading, failed or denied, empty, and a real zero total.

type LedgerAccount = {
  id?: string;
  account_code?: string;
  display_name?: string;
  account_type_code?: string;
  currency_code?: string;
  balance_available?: number;
  balance_pending?: number;
  balance_held?: number;
};

type Load = "loading" | "ready" | "failed";

const text = copy.workbench;

const cell = (v: unknown) => (v === undefined || v === null || v === "" ? text.ledger.notRecorded : String(v));

export default function LedgerPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<Load>("loading");
  const [accounts, setAccounts] = useState<LedgerAccount[]>([]);

  const load = useCallback(async () => {
    const r = await fetchApi("/ledger/accounts");
    if (!r.ok) {
      setError(r.status === 403 ? text.states.noPermission : r.error || copy.gatewayDown);
      setAccounts([]);
      setState("failed");
      return;
    }
    setError(null);
    const data = r.data as { accounts?: LedgerAccount[] };
    setAccounts(Array.isArray(data.accounts) ? data.accounts : []);
    setState("ready");
  }, [fetchApi]);

  useEffect(() => {
    load();
  }, [load]);

  const currencies = new Set(accounts.map((a) => a.currency_code));
  const complete = accounts.every((a) => typeof a.balance_available === "number");
  const total = accounts.reduce((sum, a) => sum + Number(a.balance_available), 0);
  const totalValue =
    state !== "ready" ? text.states.notLoaded : currencies.size > 1 || !complete ? text.states.unavailableShort : total.toFixed(2);
  const totalHint = currencies.size > 1 ? text.ledger.kpiTotalMixed : text.ledger.kpiTotalHint;

  return (
    <>
      <PageHeader title={copy.nav.ledger} description={text.ledger.description} />
      <Callout title={text.rails.statesTitle}>{text.rails.statesBody}</Callout>
      {error ? <ErrorBanner message={error} /> : null}
      {state === "loading" ? <LoadingState label={text.ledger.loadingLabel} /> : null}
      {state !== "loading" ? (
        <KpiGrid
          items={[
            { label: text.ledger.kpiAccounts, value: state === "ready" ? accounts.length : text.states.notLoaded },
            { label: text.ledger.kpiTotal, value: totalValue, hint: totalHint },
          ]}
        />
      ) : null}
      {state === "ready" && accounts.length === 0 ? (
        <EmptyState title={text.ledger.emptyTitle} detail={text.ledger.emptyDetail} />
      ) : null}
      {state === "ready" && accounts.length > 0 ? (
        <DataTable
          caption={text.ledger.accountsCaption}
          columns={["Account", "Name", "Type", "Currency", "Available", "Pending", "Held"]}
          rows={accounts.map((a) => [
            cell(a.account_code),
            cell(a.display_name),
            cell(a.account_type_code),
            cell(a.currency_code),
            cell(a.balance_available),
            cell(a.balance_pending),
            cell(a.balance_held),
          ])}
        />
      ) : null}
    </>
  );
}
