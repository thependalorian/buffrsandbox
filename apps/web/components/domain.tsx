"use client";

import { useEffect, useState } from "react";
import { useApi } from "../lib/api";
import { copy } from "../lib/copy";
import { Skeleton, type StatusTone } from "./ui";

/** A consent scope with its plain label; the code stays in the tooltip so a support person can still quote it. */
export function ConsentScopeBadge({ scope }: { scope?: string | null }) {
  if (!scope) return <span>-</span>;
  return (
    <span className="badge badge-neutral" title={scope}>
      {copy.scopes[scope] ?? scope}
    </span>
  );
}

const STATUS_TONE: Record<string, StatusTone> = {
  IN_FORCE: "ok",
  IN_OPERATION: "ok",
  PROPOSAL: "warn",
  PARTLY_CONFIRMED: "warn",
  UNCONFIRMED: "warn",
  NOT_MANDATORY: "neutral",
  NOT_APPLICABLE: "neutral",
};

/** How settled a legal position is, in plain words. A capability's record status is a StatusBadge; this is the status of the law behind it. */
export function CapabilityStatusBadge({ status }: { status?: string | null }) {
  if (!status) return <span>-</span>;
  return <span className={`badge badge-${STATUS_TONE[status] ?? "neutral"}`}>{copy.capabilityStatus[status] ?? status}</span>;
}

type Provision = { citation_code: string; provision_ref: string; summary: string; verbatim_excerpt?: string | null; instrument_title: string; in_force?: boolean | null };

/** The exact text of one provision from the RegLens corpus, with where it comes from. Loading, missing and failed states are shown, never blank. */
export function ProvisionQuote({ citation }: { citation: string }) {
  const { fetchApi } = useApi();
  const [state, setState] = useState<"loading" | "missing" | "failed" | Provision>("loading");
  useEffect(() => {
    let live = true;
    fetchApi(`/buffr-reglens/corpus/provisions?citation=${encodeURIComponent(citation)}`).then((r) => {
      if (!live) return;
      if (!r.ok) return setState("failed");
      const rows = (r.data as { provisions?: Provision[] }).provisions ?? [];
      setState(rows[0] ?? "missing");
    });
    return () => { live = false; };
  }, [fetchApi, citation]);
  if (state === "loading") return <Skeleton />;
  if (state === "missing") return <p className="panel-desc">{copy.provision.missing} ({citation})</p>;
  if (state === "failed") return <p className="panel-desc">{copy.provision.failed}</p>;
  return (
    <figure>
      <blockquote>{state.verbatim_excerpt || state.summary}</blockquote>
      <figcaption className="panel-desc">{state.instrument_title}, {state.provision_ref}</figcaption>
    </figure>
  );
}
