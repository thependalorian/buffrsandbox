"use client";

import { copy } from "../../../lib/copy";
import { BasisDetail, useLegalBasis } from "../../../components/LegalBasis";
import { CapabilityStatusBadge } from "../../../components/domain";
import { DataTable, KpiGrid, PageHeader, Panel } from "../../../components/ui";

export default function LegalBasisPage() {
  const bases = useLegalBasis() ?? [];
  const services = new Set(bases.flatMap((b) => b.services ?? []));
  return (
    <>
      <PageHeader title={copy.nav.legalBasis} description={copy.revenue.legalBasisDescription} />
      <KpiGrid items={[{ label: "Capabilities", value: bases.length }, { label: "Services covered", value: services.size }]} />
      <DataTable
        columns={["Capability", "Status", "Services"]}
        rows={bases.map((b) => [b.label, <CapabilityStatusBadge key={b.code} status={b.status} />, (b.services ?? []).join(", ")])}
      />
      {bases.map((b) => <Panel key={b.code} title={b.label}><BasisDetail b={b} /></Panel>)}
    </>
  );
}
