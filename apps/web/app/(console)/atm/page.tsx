"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import { DataTable, ErrorBanner, KpiGrid, PageHeader, StatusBadge } from "../../../components/ui";

// atm-service (docs/schema.md: atm_terminals, atm_transactions) had no
// console route until this page.

type AtmTerminal = {
  id?: string;
  terminal_code?: string;
  atm_type?: string;
  operator_name?: string;
  region?: string;
  status?: string;
};

export default function AtmPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [terminals, setTerminals] = useState<AtmTerminal[]>([]);

  const load = useCallback(async () => {
    const r = await fetchApi("/atm/terminals");
    if (!r.ok) {
      setError(r.error || copy.gatewayDown);
      setTerminals([]);
      return;
    }
    setError(null);
    const data = r.data as { terminals?: AtmTerminal[] };
    setTerminals(Array.isArray(data.terminals) ? data.terminals : []);
  }, [fetchApi]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      <PageHeader title={copy.nav.atm} description="Simulated Namibian ATM / VTM / blockchain-ATM network. No real cash movement -- crypto legs are fully local/simulated." />
      {error ? <ErrorBanner message={error} /> : null}
      <KpiGrid items={[{ label: "Terminals", value: terminals.length }]} />
      <DataTable
        columns={["Terminal", "Type", "Operator", "Region", "Status"]}
        rows={terminals.map((t) => [
          t.terminal_code || "—",
          t.atm_type || "—",
          t.operator_name || "—",
          t.region || "—",
          <StatusBadge key="s" status={t.status || "UNKNOWN"} />,
        ])}
      />
    </>
  );
}
