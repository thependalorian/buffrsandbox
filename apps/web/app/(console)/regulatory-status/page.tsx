"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import { DataTable, ErrorBanner, KpiGrid, PageHeader, StatusBadge } from "../../../components/ui";

// regulatory-status-service (docs/schema.md: regulatory_status_fixtures,
// regulatory_status_checks) had no console route until this page. Sandbox-only
// simulated TPP regulatory-status gate -- not a Konsentus integration, not a
// live registry lookup. Gates open-banking-service's GET /authorize and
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

  const load = useCallback(async () => {
    const r = await fetchApi("/regulatory-status/checks");
    if (!r.ok) {
      setError(r.error || copy.gatewayDown);
      setChecks([]);
      return;
    }
    setError(null);
    const data = r.data as { checks?: StatusCheck[] };
    setChecks(Array.isArray(data.checks) ? data.checks : []);
  }, [fetchApi]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      <PageHeader title={copy.nav.regulatoryStatus} description="Sandbox-only simulated TPP regulatory-status checks. Gates open-banking-service authorization and pis-service payments -- the platform's first real non-200 HTTP status path." />
      {error ? <ErrorBanner message={error} /> : null}
      <KpiGrid items={[{ label: "Checks logged", value: checks.length }]} />
      <DataTable
        columns={["TPP ref", "Requested by", "Status returned", "Override", "Checked"]}
        rows={checks.map((c) => [
          c.tpp_ref || "—",
          c.requested_by_service || "—",
          <StatusBadge key="s" status={c.status_returned || "UNKNOWN"} />,
          c.overridden_via_header ? "Yes" : "No",
          c.checked_at ? new Date(c.checked_at).toLocaleString() : "—",
        ])}
      />
    </>
  );
}
