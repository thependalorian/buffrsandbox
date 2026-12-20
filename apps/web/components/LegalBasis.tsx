"use client";

import { useEffect, useState } from "react";
import { useApi } from "../lib/api";
import { copy } from "../lib/copy";
import { CapabilityStatusBadge, ProvisionQuote } from "./domain";
import { ErrorBanner, Panel, Skeleton } from "./ui";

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

/** One read of the register that guard:legal-basis enforces. Pass a service to narrow it to the rows naming that service. Loading, failed and empty stay distinct. */
export function useLegalBasisState(service?: string): { bases: Basis[]; state: "loading" | "ready" | "failed" } {
  const { fetchApi } = useApi();
  const [res, setRes] = useState<{ bases: Basis[]; state: "loading" | "ready" | "failed" }>({ bases: [], state: "loading" });
  useEffect(() => {
    let live = true;
    fetchApi(`/framework-register/legal-basis${service ? `?service=${encodeURIComponent(service)}` : ""}`).then((r) => {
      if (live) setRes(r.ok ? { bases: (r.data as { bases?: Basis[] }).bases ?? [], state: "ready" } : { bases: [], state: "failed" });
    });
    return () => { live = false; };
  }, [fetchApi, service]);
  return res;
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
  const { bases, state } = useLegalBasisState(service);
  return (
    <Panel title={copy.revenue.legalBasisTitle} description={copy.revenue.legalBasisDescription}>
      {state === "loading" ? <Skeleton /> : state === "failed" ? <ErrorBanner message={copy.consoleStates.legalBasis.failed} /> : bases.length === 0 ? <p>{copy.revenue.legalBasisNone}</p> : bases.map((b) => <BasisDetail key={b.code} b={b} />)}
    </Panel>
  );
}
