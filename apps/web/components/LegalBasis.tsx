"use client";

import { useEffect, useState } from "react";
import { useApi } from "../lib/api";
import { copy } from "../lib/copy";
import { CapabilityStatusBadge, ProvisionQuote } from "./domain";
import { Panel } from "./ui";

export type Basis = {
  code: string;
  label: string;
  status?: string;
  note?: string;
  eta_sections?: string[];
  sector_instruments?: string[];
  services?: string[];
  corpus_citations?: string[];
};

/** One read of the register that guard:legal-basis enforces. Pass a service to narrow it to the rows naming that service. */
export function useLegalBasis(service?: string): Basis[] | null {
  const { fetchApi } = useApi();
  const [bases, setBases] = useState<Basis[] | null>(null);
  useEffect(() => {
    let live = true;
    fetchApi(`/framework-register/legal-basis${service ? `?service=${encodeURIComponent(service)}` : ""}`).then((r) => {
      if (live) setBases(r.ok ? ((r.data as { bases?: Basis[] }).bases ?? []) : []);
    });
    return () => { live = false; };
  }, [fetchApi, service]);
  return bases;
}

export function BasisDetail({ b }: { b: Basis }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <p><strong>{b.label}</strong> <CapabilityStatusBadge status={b.status} /></p>
      {b.eta_sections?.length ? <ul>{b.eta_sections.map((s) => <li key={s}>{s}</li>)}</ul> : null}
      {b.sector_instruments?.length ? <ul>{b.sector_instruments.map((s) => <li key={s}>{s}</li>)}</ul> : null}
      {b.note ? <p className="panel-desc">{b.note}</p> : null}
      {b.corpus_citations?.length ? (
        <details onToggle={(e) => setOpen((e.currentTarget as HTMLDetailsElement).open)}>
          <summary>{copy.provision.show}</summary>
          {open ? b.corpus_citations.map((c) => <ProvisionQuote key={c} citation={c} />) : null}
        </details>
      ) : null}
    </div>
  );
}

export function LegalBasis({ service }: { service: string }) {
  const bases = useLegalBasis(service);
  return (
    <Panel title={copy.revenue.legalBasisTitle} description={copy.revenue.legalBasisDescription}>
      {bases === null ? null : bases.length === 0 ? <p>{copy.revenue.legalBasisNone}</p> : bases.map((b) => <BasisDetail key={b.code} b={b} />)}
    </Panel>
  );
}
