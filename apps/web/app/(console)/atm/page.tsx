"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import { DataTable, ErrorBanner, KpiGrid, PageHeader, StatusBadge } from "../../../components/ui";
import { failureMessage, LoadGate, type LoadState } from "../../../components/domain";
import { CapabilityClassNote } from "../../../components/CapabilityClassNote";

// atm-service (docs/DATABASE.md: atm_terminals, atm_transactions) had no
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
  const [state, setState] = useState<LoadState>("loading");

  const load = useCallback(async () => {
    const r = await fetchApi("/atm/terminals");
    if (!r.ok) {
      setError(failureMessage(r));
      setTerminals([]);
      setState("failed");
      return;
    }
    setError(null);
    const data = r.data as { terminals?: AtmTerminal[] };
    setTerminals(Array.isArray(data.terminals) ? data.terminals : []);
    setState("ready");
  }, [fetchApi]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      <PageHeader title={copy.nav.atm} description="A simulated Namibian ATM, VTM and blockchain-ATM network on synthetic data. No real cash moves and every crypto leg stays inside the sandbox." />
      <CapabilityClassNote code="ATM_NETWORK" />
      {error ? <ErrorBanner message={error} /> : null}
      <LoadGate state={state} label={copy.workbench.states.loading}>
      <KpiGrid items={[{ label: "Terminals", value: terminals.length }]} />
      <DataTable
        caption="Terminals"
        columns={["Terminal", "Type", "Operator", "Region", "Status"]}
        rows={terminals.map((t) => [
          t.terminal_code || "—",
          t.atm_type || "—",
          t.operator_name || "—",
          t.region || "—",
          <StatusBadge key="s" status={t.status || "UNKNOWN"} />,
        ])}
      />
      </LoadGate>
    </>
  );
}
