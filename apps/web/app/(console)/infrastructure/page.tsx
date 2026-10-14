"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import { DataTable, ErrorBanner, KpiGrid, PageHeader, StatusBadge } from "../../../components/ui";

// infrastructure-service (docs/schema.md: usf_towers, usf_subsidy_disbursements,
// usf_coverage_gaps) had no console route until this page. CRAN Universal
// Service Fund reference/test data -- sandbox seed, not a live CRAN feed.

type Tower = {
  id?: string;
  tower_code?: string;
  region?: string;
  operator_name?: string;
  tower_type?: string;
  population_covered?: number;
  status?: string;
};

type CoverageGap = {
  region?: string;
  population?: number;
  coverage_pct?: number;
};

export default function InfrastructurePage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [towers, setTowers] = useState<Tower[]>([]);
  const [gaps, setGaps] = useState<CoverageGap[]>([]);

  const load = useCallback(async () => {
    const [t, g] = await Promise.all([
      fetchApi("/infrastructure/towers"),
      fetchApi("/infrastructure/coverage-gaps"),
    ]);
    if (!t.ok) {
      setError(t.error || copy.gatewayDown);
      setTowers([]);
    } else {
      setError(null);
      setTowers(((t.data as { towers?: Tower[] }).towers) || []);
    }
    if (g.ok) {
      setGaps(((g.data as { coverage_gaps?: CoverageGap[] }).coverage_gaps) || []);
    }
  }, [fetchApi]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      <PageHeader title={copy.nav.infrastructure} description="CRAN Universal Service Fund tower rollout, subsidy disbursement, and coverage-gap reference data -- sandbox seed data, not a live CRAN feed." />
      {error ? <ErrorBanner message={error} /> : null}
      <KpiGrid
        items={[
          { label: "Towers", value: towers.length },
          { label: "Coverage gaps flagged", value: gaps.length },
        ]}
      />
      <DataTable
        columns={["Tower", "Region", "Operator", "Type", "Population covered", "Status"]}
        rows={towers.map((t) => [
          t.tower_code || "—",
          t.region || "—",
          t.operator_name || "—",
          t.tower_type || "—",
          t.population_covered ?? "—",
          <StatusBadge key="s" status={t.status || "UNKNOWN"} />,
        ])}
      />
    </>
  );
}
