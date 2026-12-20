"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import { DataTable, ErrorBanner, KpiGrid, PageHeader, StatusBadge } from "../../../components/ui";
import { failureMessage, LoadGate, type LoadState } from "../../../components/domain";

// regulatory-status-service (docs/DATABASE.md: regulatory_status_fixtures,
// regulatory_status_checks) had no console route until this page. Sandbox-only
// simulated TPP regulatory-status gate -- not a Konsentus integration, not a
// live registry lookup. Gates oidc-service's GET /authorize and
// pis-service's POST /payments.

type StatusCheck = {
  id?: string;
  tpp_ref?: string;
  requested_by_service?: string;
  status_returned?: string;
  overridden_via_header?: boolean;
  checked_at?: string;
};

export default function RegulatoryStatusPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [checks, setChecks] = useState<StatusCheck[]>([]);
  const [state, setState] = useState<LoadState>("loading");

  const load = useCallback(async () => {
    const r = await fetchApi("/regulatory-status/checks");
    if (!r.ok) {
      setError(failureMessage(r));
      setChecks([]);
      setState("failed");
      return;
    }
    setError(null);
    const data = r.data as { checks?: StatusCheck[] };
    setChecks(Array.isArray(data.checks) ? data.checks : []);
    setState("ready");
  }, [fetchApi]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      <PageHeader title={copy.nav.regulatoryStatus} description="Simulated third party provider status checks on synthetic data. They gate authorization and payments inside the sandbox. A returned status is not a registry lookup and not a regulator decision." />
      {error ? <ErrorBanner message={error} /> : null}
      <LoadGate state={state} label={copy.workbench.states.loading}>
      <KpiGrid items={[{ label: "Checks logged", value: checks.length }]} />
      <DataTable
        caption="Regulatory status checks"
        columns={["TPP ref", "Requested by", "Status returned", "Override", "Checked"]}
        rows={checks.map((c) => [
          c.tpp_ref || "—",
          c.requested_by_service || "—",
          <StatusBadge key="s" status={c.status_returned || "UNKNOWN"} />,
          c.overridden_via_header ? "Yes" : "No",
          c.checked_at ? new Date(c.checked_at).toLocaleString() : "—",
        ])}
      />
      </LoadGate>
    </>
  );
}
