"use client";

import { copy } from "../../../lib/copy";
import { BasisDetail, useLegalBasisState } from "../../../components/LegalBasis";
import { CapabilityStatusBadge } from "../../../components/domain";
import { DataTable, EmptyState, ErrorBanner, KpiGrid, PageHeader, Panel, Skeleton } from "../../../components/ui";

export default function LegalBasisPage() {
  const { bases, state } = useLegalBasisState();
  const t = copy.consoleStates.legalBasis;
  const services = new Set(bases.flatMap((b) => b.services ?? []));
  return (
    <>
      <PageHeader title={copy.nav.legalBasis} description={copy.revenue.legalBasisDescription} />
      {state === "loading" ? <Skeleton /> : null}
      {state === "failed" ? <ErrorBanner message={t.failed} /> : null}
      {state === "ready" ? (
        bases.length === 0 ? (
          <EmptyState title={t.empty} />
        ) : (
          <>
            <KpiGrid items={[{ label: t.capabilities, value: bases.length }, { label: t.servicesCovered, value: services.size }]} />
            <DataTable
              caption={t.tableCaption}
              columns={[...t.columns]}
              rows={bases.map((b) => [b.label, <CapabilityStatusBadge key={b.code} status={b.status} />, (b.services ?? []).join(", ")])}
            />
            {bases.map((b) => <Panel key={b.code} title={b.label}><BasisDetail b={b} /></Panel>)}
          </>
        )
      ) : null}
    </>
  );
}
