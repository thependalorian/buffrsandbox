"use client";

import { type ReactNode, useEffect, useState } from "react";
import { type ApiResult, useApi } from "../lib/api";
import { copy } from "../lib/copy";
import { Button, Callout, DataTable, EmptyState, ErrorBanner, LoadingState, Skeleton, StatusBadge, type StatusTone, statusTone } from "./ui";

const text = copy.primitives;

function when(value?: string | null): string {
  return value ? new Date(value).toLocaleString() : text.notSet;
}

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

export type EvidenceField = { label: string; value: ReactNode };

/** One piece of evidence: what it is, where it stands, its fields and the hash that fixes its content. */
export function EvidenceCard({ title, status, fields, hash }: { title: string; status?: string; fields: EvidenceField[]; hash?: string | null }) {
  return (
    <article className={`resource-card resource-card-${status ? statusTone(status) : "neutral"}`}>
      <div className="resource-card-header">
        <span className="resource-card-title">{title}</span>
        {status ? <StatusBadge status={status} /> : null}
      </div>
      <dl className="evidence-fields">
        {fields.map((f) => (
          <div key={f.label}>
            <dt>{f.label}</dt>
            <dd>{f.value}</dd>
          </div>
        ))}
      </dl>
      {hash ? <code className="evidence-hash" title={text.contentHash}>{hash}</code> : null}
    </article>
  );
}

export type TimelineEntry = { key: string; label: string; state: string; at?: string | null; detail?: ReactNode };

/** Ordered states of one rail or journey, oldest first, each with its own tone. Loading, error and empty states are shown, never blank. */
export function RailStateTimeline({ entries, loading, error, emptyTitle = text.timeline.empty, emptyDetail }: { entries: TimelineEntry[]; loading?: boolean; error?: string | null; emptyTitle?: string; emptyDetail?: string }) {
  if (loading) return <Skeleton />;
  if (error) return <ErrorBanner message={error} />;
  if (entries.length === 0) return <EmptyState title={emptyTitle} detail={emptyDetail} />;
  return (
    <ol className="timeline">
      {entries.map((e) => (
        <li key={e.key} className={`timeline-entry timeline-${statusTone(e.state)}`}>
          <div className="timeline-head">
            <strong>{e.label}</strong>
            <StatusBadge status={e.state} />
            {e.at ? <time dateTime={e.at}>{when(e.at)}</time> : null}
          </div>
          {e.detail ? <div className="timeline-detail">{e.detail}</div> : null}
        </li>
      ))}
    </ol>
  );
}

export type SupervisorPosition = { regulator_id?: string; regulator_code: string; regulator_name?: string; review_status: string; latest_reason?: string | null };
export type RecordedDecision = { id: string; regulator_id: string; decision_type_code: string; decision_code: string; instrument_ref: string; reason: string; created_at: string };

/** One card per supervisor, each with its own position and reason. No combined verdict and no lead supervisor. */
export function RegulatorDecisionPanel({ positions, decisions = [], disagreement }: { positions: SupervisorPosition[]; decisions?: RecordedDecision[]; disagreement?: boolean }) {
  const t = text.decision;
  if (positions.length === 0) return <EmptyState title={t.empty} detail={t.emptyDetail} />;
  return (
    <>
      {disagreement ? <Callout title="Different positions" tone="warn">{t.disagreement}</Callout> : null}
      <div className="resource-card-grid">
        {positions.map((p) => {
          const own = decisions.filter((d) => d.regulator_id === p.regulator_id);
          return (
            <article key={p.regulator_code} className={`resource-card resource-card-${statusTone(p.review_status)}`}>
              <div className="resource-card-header">
                <span className="resource-card-title">{p.regulator_name || p.regulator_code}</span>
                <StatusBadge status={p.review_status} />
              </div>
              <p className="resource-card-meta">{p.latest_reason || t.noReason}</p>
              <DecisionHistory decisions={own} />
            </article>
          );
        })}
      </div>
    </>
  );
}

function DecisionHistory({ decisions }: { decisions: RecordedDecision[] }) {
  const t = text.decision;
  if (decisions.length === 0) return <p className="resource-card-meta">{t.noDecisions}</p>;
  return (
    <ul className="resource-card-meta">
      {decisions.map((d) => (
        <li key={d.id}>
          <StatusBadge status={d.decision_code} /> {d.decision_type_code}. {t.instrument}: {d.instrument_ref}. {d.reason} ({when(d.created_at)})
        </li>
      ))}
    </ul>
  );
}

export type ExitPack = {
  regulator_reviews?: Array<{ code: string; name: string; review_status: string; reviewed_at?: string | null }>;
  application_requirements?: Array<{ requirement_code: string; status: string; content_sha256?: string | null; provided_at?: string | null }>;
  progress_reports?: Array<{ report_type_code: string; status: string; due_at?: string | null; submitted_at?: string | null }>;
  activity_log?: unknown[];
  exit_certificates?: Array<{ id: string; status: string; onward_path?: string | null; issued_at?: string | null }>;
  generated_at?: string;
};

/** The exit pack of one application, read from the lifecycle service. It always states that the pack is not a licence. */
export function ExitEvidencePanel({ pack, loading, error }: { pack: ExitPack | null; loading?: boolean; error?: string | null }) {
  const t = text.exit;
  if (loading) return <Skeleton />;
  if (error) return <ErrorBanner message={error} />;
  if (!pack) return <EmptyState title={t.empty} detail={t.emptyDetail} />;
  return (
    <>
      <Callout title="Not a licence" tone="warn">{t.notLicence}</Callout>
      <p className="panel-desc">{t.generated}: {when(pack.generated_at)}. {t.activity}: {pack.activity_log?.length ?? 0}.</p>
      <ExitSection title={t.reviews} empty={t.noReviews} count={pack.regulator_reviews?.length}>
        <DataTable columns={["Supervisor", "Position", t.generated]} rows={(pack.regulator_reviews ?? []).map((r) => [r.name || r.code, <StatusBadge key={r.code} status={r.review_status} />, when(r.reviewed_at)])} />
      </ExitSection>
      <ExitSection title={t.certificates} empty={t.noCertificates} count={pack.exit_certificates?.length}>
        <div className="resource-card-grid">
          {(pack.exit_certificates ?? []).map((c) => (
            <EvidenceCard key={c.id} title={c.id.slice(0, 8)} status={c.status} fields={[{ label: t.onwardPath, value: c.onward_path || text.notSet }, { label: t.issued, value: when(c.issued_at) }]} />
          ))}
        </div>
      </ExitSection>
      <ExitSection title={t.items} empty={t.noItems} count={pack.application_requirements?.length}>
        <div className="resource-card-grid">
          {(pack.application_requirements ?? []).map((i) => (
            <EvidenceCard key={i.requirement_code} title={i.requirement_code} status={i.status} fields={[{ label: t.required, value: when(i.provided_at) }]} hash={i.content_sha256} />
          ))}
        </div>
      </ExitSection>
      <ExitSection title={t.reports} empty={t.noReports} count={pack.progress_reports?.length}>
        <DataTable columns={["Report", "Status", "Due", "Submitted"]} rows={(pack.progress_reports ?? []).map((r) => [r.report_type_code, <StatusBadge key={r.report_type_code + r.due_at} status={r.status} />, when(r.due_at), when(r.submitted_at)])} />
      </ExitSection>
    </>
  );
}

function ExitSection({ title, empty, count, children }: { title: string; empty: string; count?: number; children: ReactNode }) {
  return (
    <section>
      <h3>{title}</h3>
      {count ? children : <p className="panel-desc">{empty}</p>}
    </section>
  );
}

export type FindingForReview = { id: string; title?: string; summary?: string; status?: string };

/** A RegLens finding with its human review state in plain view. Refining or rejecting needs written reasons, so the notes go to the service. */
export function RegLensFindingCard({ finding, busy, onReview }: { finding: FindingForReview; busy?: string | null; onReview: (action: "APPROVE" | "REFINE" | "REJECT", notes: string) => void }) {
  const t = text.finding;
  const [notes, setNotes] = useState("");
  const [missing, setMissing] = useState(false);
  const status = finding.status || "PENDING";
  const pending = status === "PENDING";
  function act(action: "APPROVE" | "REFINE" | "REJECT") {
    if (action !== "APPROVE" && !notes.trim()) return setMissing(true);
    setMissing(false);
    onReview(action, notes.trim());
  }
  const working = Boolean(busy);
  return (
    <article className={`resource-card resource-card-${statusTone(status)}`}>
      <div className="resource-card-header">
        <span className="resource-card-title">{finding.title || finding.id}</span>
        <StatusBadge status={status} />
      </div>
      <p>{finding.summary || t.noSummary}</p>
      <p className="resource-card-meta">{pending ? t.awaiting : t.reviewed}</p>
      {pending ? (
        <>
          <label htmlFor={`notes-${finding.id}`} className="resource-card-meta">{t.notesLabel}</label>
          <textarea id={`notes-${finding.id}`} value={notes} onChange={(e) => setNotes(e.target.value)} aria-invalid={missing} />
          {missing ? <ErrorBanner message={t.notesRequired} /> : null}
          <div className="resource-card-actions">
            <Button onClick={() => act("APPROVE")} disabled={working}>{t.approve}</Button>
            <Button variant="ghost" onClick={() => act("REFINE")} disabled={working}>{t.refine}</Button>
            <Button variant="danger" onClick={() => act("REJECT")} disabled={working}>{t.reject}</Button>
          </div>
        </>
      ) : null}
    </article>
  );
}

export type WorkspaceForCard = { id?: string; status?: string; dataset_bundle?: string; endpoint_url?: string | null; container_id?: string | null; idle_timeout_minutes?: number; last_active_at?: string; air_gapped?: boolean; egress_policy_code?: string };

/** A workspace with its real state: whether a container backs it, its endpoint, idle limit and last activity. */
export function WorkspaceStatusCard({ workspace, actions }: { workspace: WorkspaceForCard; actions?: ReactNode }) {
  const t = text.workspace;
  const real = Boolean(workspace.container_id && workspace.endpoint_url);
  const status = workspace.status || "UNKNOWN";
  return (
    <article className={`resource-card resource-card-${statusTone(status)}`}>
      <div className="resource-card-header">
        <span className="resource-card-title">{workspace.id || text.notSet}</span>
        <StatusBadge status={status} />
      </div>
      <dl className="evidence-fields">
        <div><dt>{t.bundle}</dt><dd>{workspace.dataset_bundle || text.notSet}</dd></div>
        <div><dt>Compute</dt><dd>{real ? t.container : t.shell}</dd></div>
        <div><dt>Endpoint</dt><dd>{workspace.endpoint_url || t.noEndpoint}</dd></div>
        <div><dt>{t.idle}</dt><dd>{workspace.idle_timeout_minutes ?? text.notSet} {t.minutes}</dd></div>
        <div><dt>{t.lastActive}</dt><dd>{workspace.last_active_at ? when(workspace.last_active_at) : t.never}</dd></div>
        <div><dt>Air-gapped</dt><dd>{workspace.air_gapped ? `Yes (${workspace.egress_policy_code || 'default deny'})` : 'No'}</dd></div>
      </dl>
      {actions ? <div className="resource-card-actions">{actions}</div> : null}
    </article>
  );
}

export type ScorecardForVendor = { id?: string; status?: string; performance_score?: number | string | null; security_score?: number | string | null; compliance_score?: number | string | null; cost_score?: number | string | null };

function ScoreMeter({ label, value }: { label: string; value?: number | string | null }) {
  const n = value == null ? null : Number(value);
  return (
    <div>
      <dt>{label}</dt>
      <dd>{n == null || Number.isNaN(n) ? text.scorecard.unscored : <meter min={0} max={1} value={n} aria-label={label}>{Math.round(n * 100)}%</meter>} {n == null ? null : `${Math.round(n * 100)}%`}</dd>
    </div>
  );
}

/** The four scores a buyer recorded for one vendor listing. Scores run from 0 to 1 and the card says they stay private. */
export function VendorScorecard({ scorecard }: { scorecard: ScorecardForVendor }) {
  const t = text.scorecard;
  const status = scorecard.status || "DRAFT";
  return (
    <article className={`resource-card resource-card-${statusTone(status)}`}>
      <div className="resource-card-header">
        <span className="resource-card-title">{scorecard.id?.slice(0, 8) || text.notSet}</span>
        <StatusBadge status={status} />
      </div>
      <dl className="evidence-fields">
        <ScoreMeter label={t.performance} value={scorecard.performance_score} />
        <ScoreMeter label={t.security} value={scorecard.security_score} />
        <ScoreMeter label={t.compliance} value={scorecard.compliance_score} />
        <ScoreMeter label={t.cost} value={scorecard.cost_score} />
      </dl>
      <p className="resource-card-meta">{t.private}</p>
    </article>
  );
}

type FaultScenario = { code: string; label: string; http_status: string | null; message: string | null; delay_ms: string | null };

function describeFault(s: FaultScenario): string {
  const t = text.fault;
  if (s.delay_ms && !s.http_status) return `${t.delays} ${Number(s.delay_ms) / 1000} ${t.seconds}`;
  return `${t.answers} ${s.http_status}: ${s.message}.`;
}

/** Picks one of the bank simulator's fault scenarios. The list is read from configuration, so a new scenario appears without a release. */
export function FaultScenarioPicker({ id, value, onChange }: { id: string; value: string; onChange: (code: string) => void }) {
  const { fetchApi } = useApi();
  const t = text.fault;
  const [state, setState] = useState<"loading" | "failed" | FaultScenario[]>("loading");
  useEffect(() => {
    let live = true;
    fetchApi("/bank/fault-scenarios").then((r) => {
      if (!live) return;
      const rows = (r.data as { scenarios?: FaultScenario[] } | null)?.scenarios;
      setState(r.ok && Array.isArray(rows) ? rows : "failed");
    });
    return () => { live = false; };
  }, [fetchApi]);
  if (state === "loading") return <Skeleton />;
  if (state === "failed") return <ErrorBanner message={t.failed} />;
  if (state.length === 0) return <EmptyState title={t.empty} />;
  const chosen = state.find((s) => s.code === value);
  return (
    <div className="field">
      <label htmlFor={id}>{t.label}</label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{t.none}</option>
        {state.map((s) => <option key={s.code} value={s.code}>{s.label}</option>)}
      </select>
      {chosen ? <p className="panel-desc">{describeFault(chosen)}</p> : null}
    </div>
  );
}

export type LoadState = "loading" | "ready" | "failed";

/** One failure sentence: no permission stays distinct from an unavailable service. */
export function failureMessage(r: ApiResult): string {
  return r.status === 401 || r.status === 403 ? copy.workbench.states.noPermission : r.error || copy.gatewayDown;
}

/** Shows a loading state, hides stale or invented content on failure (the page shows the error), renders children when ready. */
export function LoadGate({ state, label, children }: { state: LoadState; label: string; children: ReactNode }) {
  if (state === "loading") return <LoadingState label={label} />;
  return state === "ready" ? <>{children}</> : null;
}
