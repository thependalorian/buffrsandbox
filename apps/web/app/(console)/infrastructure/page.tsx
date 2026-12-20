"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import { Callout, DataTable, ErrorBanner, KpiGrid, PageHeader, StatusBadge } from "../../../components/ui";
import { failureMessage, LoadGate, type LoadState } from "../../../components/domain";
import { CapabilityClassNote } from "../../../components/CapabilityClassNote";

// infrastructure-service (docs/DATABASE.md: usf_towers, usf_subsidy_disbursements,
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
  const [state, setState] = useState<LoadState>("loading");

  const load = useCallback(async () => {
    const [t, g] = await Promise.all([
      fetchApi("/infrastructure/towers"),
      fetchApi("/infrastructure/coverage-gaps"),
    ]);
    const bad = [t, g].find((x) => !x.ok);
    if (bad) {
      setError(failureMessage(bad));
      setTowers([]);
      setGaps([]);
      setState("failed");
      return;
    }
    setError(null);
    setTowers(((t.data as { towers?: Tower[] }).towers) || []);
    setGaps(((g.data as { coverage_gaps?: CoverageGap[] }).coverage_gaps) || []);
    setState("ready");
  }, [fetchApi]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      <PageHeader title={copy.nav.infrastructure} description="Tower rollout and coverage-gap data modelled on the CRAN Universal Service Fund. It is sandbox seed data, not a live CRAN feed, and it implies no CRAN endorsement." />
      <CapabilityClassNote code="USF_INFRASTRUCTURE" />
      {error ? <ErrorBanner message={error} /> : null}
      <LoadGate state={state} label={copy.workbench.states.loading}>
      <KpiGrid
        items={[
          { label: "Towers", value: towers.length },
          { label: "Coverage gaps flagged", value: gaps.length },
        ]}
      />
      <DataTable
        caption="Towers"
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
      <DataTable
        caption="Coverage gaps"
        columns={["Region", "Population", "Coverage"]}
        rows={gaps.map((x) => [x.region ?? copy.workbench.ledger.notRecorded, x.population ?? copy.workbench.ledger.notRecorded, x.coverage_pct === undefined ? copy.workbench.ledger.notRecorded : `${x.coverage_pct}%`])}
      />
      </LoadGate>
    </>
  );
}
