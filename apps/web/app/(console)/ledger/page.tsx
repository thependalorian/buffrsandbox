"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import { DataTable, ErrorBanner, KpiGrid, PageHeader } from "../../../components/ui";

// ledger-service (docs/schema.md: ledger_*, reconciliation_*) had no console
// route until this page. Reference/lookup table shape (accounts + balances)
// -- table+action pattern (docs/design-system.md Section 5), not a fleet
// grid, since accounts are reference data, not independently-operable
// resources the way workspaces/risk cases are.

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

export default function LedgerPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [accounts, setAccounts] = useState<LedgerAccount[]>([]);

  const load = useCallback(async () => {
    const r = await fetchApi("/ledger/accounts");
    if (!r.ok) {
      setError(r.error || copy.gatewayDown);
      setAccounts([]);
      return;
    }
    setError(null);
    const data = r.data as { accounts?: LedgerAccount[] };
    setAccounts(Array.isArray(data.accounts) ? data.accounts : []);
  }, [fetchApi]);

  useEffect(() => {
    load();
  }, [load]);

  const totalAvailable = accounts.reduce((sum, a) => sum + Number(a.balance_available || 0), 0);

  return (
    <>
      <PageHeader title={copy.nav.ledger} description="Product double-entry ledger and reconciliation -- distinct from NISS settlement. Immutable postings; corrections are reversal journals, never edits." />
      {error ? <ErrorBanner message={error} /> : null}
      <KpiGrid
        items={[
          { label: "Ledger accounts", value: accounts.length },
          { label: "Total available", value: totalAvailable.toFixed(2), hint: "Sum across accounts, NAD" },
        ]}
      />
      <DataTable
        columns={["Account", "Name", "Type", "Currency", "Available", "Pending", "Held"]}
        rows={accounts.map((a) => [
          a.account_code || "—",
          a.display_name || "—",
          a.account_type_code || "—",
          a.currency_code || "—",
          a.balance_available ?? "—",
          a.balance_pending ?? "—",
          a.balance_held ?? "—",
        ])}
      />
    </>
  );
}
