"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import { Callout, DataTable, ErrorBanner, KpiGrid, PageHeader, StatusBadge } from "../../../components/ui";
import { LegalBasis } from "../../../components/LegalBasis";

type Row = Record<string, string | number | null>;

export default function FrameworkRegisterPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [versions, setVersions] = useState<Row[]>([]);
  const [adoptions, setAdoptions] = useState<Row[]>([]);
  const [changes, setChanges] = useState<Row[]>([]);

  const load = useCallback(async () => {
    const [v, a, c] = await Promise.all([fetchApi("/framework-register/versions"), fetchApi("/framework-register/adoptions"), fetchApi("/framework-register/change-requests")]);
    setError(v.ok ? null : v.error || copy.gatewayDown);
    setVersions(v.ok ? (v.data as { versions?: Row[] }).versions ?? [] : []);
    setAdoptions(a.ok ? (a.data as { adoptions?: Row[] }).adoptions ?? [] : []);
    setChanges(c.ok ? (c.data as { change_requests?: Row[] }).change_requests ?? [] : []);
  }, [fetchApi]);
  useEffect(() => { load(); }, [load]);

  return (
    <>
      <PageHeader title={copy.nav.frameworkRegister} description={copy.revenue.frameworkDescription} />
      {error ? <ErrorBanner message={error} /> : null}
      <KpiGrid items={[{ label: "Versions", value: versions.length }, { label: "Adoptions", value: adoptions.length }, { label: "Change requests", value: changes.length }]} />
      {adoptions.length === 0 ? <Callout title={copy.revenue.noAdoption} /> : null}
      <DataTable columns={["Version", "Issued", "Summary", "Status"]} rows={versions.map((v) => [String(v.version_number ?? "-"), String(v.issued_on ?? "-"), String(v.summary ?? "-"), <StatusBadge key="s" status={String(v.status ?? "UNKNOWN")} />])} />
      <DataTable columns={["Change", "Proposed by", "Status"]} rows={changes.map((c) => [String(c.title ?? "-"), String(c.proposed_by_regulator_code ?? "-"), <StatusBadge key="s" status={String(c.status ?? "UNKNOWN")} />])} />
      <LegalBasis service="framework-register-service" />
    </>
  );
}
