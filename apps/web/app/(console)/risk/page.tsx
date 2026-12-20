"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import {
  Button,
  Callout,
  DataTable,
  EmptyState,
  ErrorBanner,
  Field,
  KpiGrid,
  PageHeader,
  Panel,
  StatusChangeModal,
  StatusBadge,
} from "../../../components/ui";
import { failureMessage } from "../../../components/domain";
import { ResourceCardGrid } from "../../../components/layouts/ResourceCardGrid";

// risk-service (docs/DATABASE.md: risk_alerts, risk_cases) had no console route
// until this page (docs/DESIGN_SYSTEM.md Section 3.5's orphaned-services
// gap). Fraud/AML case queue -- a fleet of live, individually-actionable
// cases, so this reuses the ResourceCardGrid pattern from /workspaces
// (docs/DESIGN_SYSTEM.md Section 5's "fleet of live things" row) rather than
// a bare table.

type RiskCase = {
  id?: string;
  case_type_code?: string;
  status?: string;
  priority_code?: string;
  queue_code?: string;
  sla_due_at?: string;
  created_at?: string;
};


type SourceAlert = {
  vector_code?: string;
  action_code?: string;
  risk_score?: number;
  rule_hits?: string[];
  transaction_ref?: string;
};

type StrReport = {
  id?: string;
  risk_case_id?: string | null;
  subject_ref?: string;
  status?: string;
  ground_codes?: string[];
  simulated_reference?: string | null;
  created_at?: string;
};

type Screening = {
  id?: string;
  status?: string;
  explanation?: string;
};

// Next actions per report status. The server enforces the real transition list from config
// (financial-intelligence-service, 0078); this only decides which buttons to show.
const STR_ACTIONS: Record<string, Array<{ status: string; label: string }>> = {
  DRAFT: [{ status: "READY", label: "Mark ready for review" }, { status: "WITHDRAWN", label: "Withdraw" }],
  READY: [{ status: "HITL_APPROVED", label: "Approve" }, { status: "DRAFT", label: "Back to draft" }],
  HITL_APPROVED: [{ status: "SUBMITTED_SIMULATED", label: "Submit (simulation)" }],
};

const STR_ROLES = ["REGULATOR", "PLATFORM_ADMIN"];

function strMessage(code: string | undefined, fallback: string): string {
  return (code && copy.financialIntelligence.strErrors[code]) || fallback;
}

export default function RiskPage() {
  const { fetchApi, role } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [cases, setCases] = useState<RiskCase[]>([]);
  const [pending, setPending] = useState<{ id: string; status: string } | null>(null);
  // Allowed next statuses come from risk-service config (GET /risk/case-statuses), not a local list.
  const [nextByStatus, setNextByStatus] = useState<Record<string, string[]>>({});
  const canSeeStr = STR_ROLES.includes(role);
  const [reports, setReports] = useState<StrReport[]>([]);
  const [accessBasis, setAccessBasis] = useState<string | null>(null);
  const [reviewReason, setReviewReason] = useState("");
  const [narrative, setNarrative] = useState("");
  const [screenName, setScreenName] = useState("");
  const [screening, setScreening] = useState<Screening | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  // STR feedback renders inside the drafts panel, next to the buttons that caused it.
  const [strError, setStrError] = useState<string | null>(null);

  const loadReports = useCallback(async () => {
    if (!canSeeStr) return;
    const r = await fetchApi("/financial-intelligence/str-reports");
    if (!r.ok) {
      setError(failureMessage(r));
      setReports([]);
      return;
    }
    const data = r.data as { reports?: StrReport[]; access_basis?: string };
    setReports(Array.isArray(data.reports) ? data.reports : []);
    setAccessBasis(data.access_basis || null);
  }, [fetchApi, canSeeStr]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  async function draftReport(caseId: string) {
    const r = await fetchApi(`/risk/cases/${caseId}/str-draft`, {
      method: "POST",
      body: JSON.stringify({ ground_codes: ["OTHER"], narrative: narrative.trim() || undefined }),
    });
    const data = (r.data || {}) as { id?: string; error?: string };
    if (!r.ok || data.error) {
      setStrError(strMessage(data.error, r.error || "Draft failed"));
      setNotice(null);
      loadReports();
      return;
    }
    setStrError(null);
    setNotice(
      narrative.trim()
        ? `Report draft ${String(data.id).slice(0, 8)} created.`
        : `Report draft ${String(data.id).slice(0, 8)} created without a narrative. Write one above before you mark it ready.`,
    );
    loadReports();
  }

  async function moveReport(id: string, status: string) {
    const r = await fetchApi(`/financial-intelligence/str-reports/${id}/transition`, {
      method: "POST",
      body: JSON.stringify({
        status,
        reason: reviewReason.trim() || undefined,
        narrative: status === "READY" ? narrative.trim() || undefined : undefined,
      }),
    });
    const data = (r.data || {}) as { error?: string };
    if (!r.ok || data.error) {
      setStrError(strMessage(data.error, r.error || "Report update failed"));
      setNotice(null);
      loadReports();
      return;
    }
    setStrError(null);
    setNotice(`Report ${id.slice(0, 8)} moved to ${status}.`);
    loadReports();
  }

  async function runScreening() {
    if (!screenName.trim()) return;
    const r = await fetchApi("/financial-intelligence/screenings", {
      method: "POST",
      body: JSON.stringify({ subject_ref: "console-screening", name: screenName }),
    });
    if (!r.ok) {
      setError(r.error || "Screening failed");
      setScreening(null);
      return;
    }
    setError(null);
    setScreening(r.data as Screening);
  }
  // Explainability (docs/DESIGN_SYSTEM.md Appendix A3: "can the user tell why
  // the system flagged something, not just that it did"): risk_alerts carries
  // rule_hits/vector_code/risk_score, but nothing showed it after case
  // creation until this. Fetched on demand per case, not preloaded for every
  // row, since it's a secondary disclosure ("why"), not the primary list view.
  const [why, setWhy] = useState<Record<string, SourceAlert | null>>({});
  const [whyLoading, setWhyLoading] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await fetchApi("/risk/cases");
    if (!r.ok) {
      setError(failureMessage(r));
      setCases([]);
      return;
    }
    setError(null);
    const data = r.data as { cases?: RiskCase[] };
    setCases(Array.isArray(data.cases) ? data.cases : []);
  }, [fetchApi]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    (async () => {
      const r = await fetchApi("/risk/case-statuses");
      if (!r.ok) return;
      const data = r.data as { statuses?: Array<{ code: string; next: string[] }> };
      setNextByStatus(Object.fromEntries((data.statuses || []).map((x) => [x.code, x.next || []])));
    })();
  }, [fetchApi]);

  async function explain(id: string) {
    if (why[id] !== undefined) {
      // already fetched (or fetched-and-empty) -- toggle closed
      setWhy((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      return;
    }
    setWhyLoading(id);
    const r = await fetchApi(`/risk/cases/${id}`);
    setWhyLoading(null);
    if (!r.ok) {
      setError(r.error || "Could not load explanation");
      return;
    }
    const data = r.data as { source_alert?: SourceAlert | null };
    setWhy((prev) => ({ ...prev, [id]: data.source_alert || null }));
  }

  async function transition(id: string, status: string, reason: string) {
    const r = await fetchApi(`/risk/cases/${id}/transition`, {
      method: "POST",
      body: JSON.stringify({ status, reason }),
    });
    if (!r.ok) {
      setError(r.error || "Transition failed");
      return;
    }
    load();
  }

  const open = cases.filter((c) => c.status === "OPEN" || c.status === "IN_REVIEW").length;
  const escalated = cases.filter((c) => c.status === "ESCALATED").length;

  return (
    <>
      <PageHeader
        title={copy.nav.risk}
        description="Fraud and AML case queue. Cases start from risk alerts (fraud vectors, AML triggers) and move through review to a disposition. The system never closes a case on its own."
        actions={
          <Button variant="ghost" onClick={load}>
            Refresh
          </Button>
        }
      />
      {error ? <ErrorBanner message={error} /> : null}
      <KpiGrid
        items={[
          { label: "All cases", value: cases.length, hint: "Latest 100" },
          { label: "In review / open", value: open },
          { label: "Escalated", value: escalated, hint: "Needs case-officer attention" },
        ]}
      />
      <Panel title="Case queue" description="risk-service /cases">
        <ResourceCardGrid
          items={cases}
          keyField={(c) => c.id || ""}
          status={(c) => c.status || "UNKNOWN"}
          title={(c) => `${c.case_type_code || "CASE"} · ${c.id?.slice(0, 8)}`}
          meta={(c) => (
            <>
              <span>{c.priority_code || "—"}</span>
              <span>{c.queue_code || "—"}</span>
              <span>SLA {c.sla_due_at ? new Date(c.sla_due_at).toLocaleString() : "—"}</span>
              {c.id && why[c.id] !== undefined ? (
                why[c.id] ? (
                  <Callout title="Why this was flagged" tone="info">
                    Vector: {why[c.id]?.vector_code || "—"}. Risk score:{" "}
                    {why[c.id]?.risk_score ?? copy.workbench.ledger.notRecorded}. Rule hits:{" "}
                    {(why[c.id]?.rule_hits || []).join(", ") || "none recorded"}.{" "}
                    {copy.workbench.standIns.scoreNoTrackBody}
                  </Callout>
                ) : (
                  <Callout title="Why this was flagged" tone="warn">
                    No originating alert on record for this case.
                  </Callout>
                )
              ) : null}
            </>
          )}
          actions={(c) =>
            c.id ? (
              <>
                <Button
                  variant="ghost"
                  onClick={() => explain(String(c.id))}
                  disabled={whyLoading === c.id}
                >
                  {whyLoading === c.id
                    ? "Loading…"
                    : why[String(c.id)] !== undefined
                      ? "Hide why"
                      : "Why flagged?"}
                </Button>
                {c.case_type_code === "AML" && c.status === "ESCALATED" && canSeeStr ? (
                  <Button variant="ghost" onClick={() => draftReport(String(c.id))}>
                    Draft report
                  </Button>
                ) : null}
                {(nextByStatus[c.status || ""] || []).map((status) => (
                  <Button
                    key={status}
                    variant={status === "CLOSED" || status === "FALSE_POSITIVE" ? "danger" : "ghost"}
                    onClick={() => setPending({ id: String(c.id), status })}
                  >
                    {status}
                  </Button>
                ))}
              </>
            ) : null
          }
          emptyTitle="No open risk cases"
          emptyDetail="Cases appear here once risk-service records a fraud/AML alert with create_case set."
        />
      </Panel>
      <Panel title={copy.financialIntelligence.strTitle} description={copy.financialIntelligence.strHelp}>
        {!canSeeStr ? (
          <Callout title="Restricted" tone="info">
            {copy.financialIntelligence.strRestricted}
          </Callout>
        ) : (
          <>
            {accessBasis === "header_trust_demo" ? (
              <Callout title="Demo access" tone="warn">
                {copy.financialIntelligence.demoTrust}
              </Callout>
            ) : null}
            {strError ? <ErrorBanner message={strError} /> : null}
            {notice ? <p className="muted">{notice}</p> : null}
            <Field id="str-narrative" label={copy.financialIntelligence.narrativeLabel}>
              <textarea id="str-narrative" rows={3} value={narrative} onChange={(e) => setNarrative(e.target.value)} />
            </Field>
            <Field id="review-reason" label="Review reason (required to approve)">
              <input id="review-reason" value={reviewReason} onChange={(e) => setReviewReason(e.target.value)} />
            </Field>
            {reports.length === 0 ? (
              <EmptyState title="No report drafts" detail={copy.financialIntelligence.strEmpty} />
            ) : (
              <DataTable
                columns={["Report", "Subject", "Grounds", "Status", "Actions"]}
                rows={reports.map((r) => [
                  r.simulated_reference || r.id?.slice(0, 8) || "—",
                  r.subject_ref || "—",
                  (r.ground_codes || []).join(", ") || "—",
                  <StatusBadge key={`s-${r.id}`} status={r.status || "UNKNOWN"} />,
                  <span key={`a-${r.id}`} className="page-header-actions">
                    {(STR_ACTIONS[r.status || ""] || []).map((a) => (
                      <Button key={a.status} variant="ghost" onClick={() => moveReport(String(r.id), a.status)}>
                        {a.label}
                      </Button>
                    ))}
                  </span>,
                ])}
              />
            )}
          </>
        )}
      </Panel>
      <Panel title={copy.financialIntelligence.screeningTitle} description={copy.financialIntelligence.screeningHelp}>
        <Field id="screen-name" label="Name to screen">
          <input id="screen-name" value={screenName} onChange={(e) => setScreenName(e.target.value)} placeholder="Sandbox Fixture Person Alpha" />
        </Field>
        <Button onClick={runScreening} disabled={!screenName.trim()}>
          Screen name
        </Button>
        {screening ? (
          <Callout title={`Result: ${screening.status || "—"}`} tone={screening.status === "CLEAR" ? "ok" : "warn"}>
            {screening.explanation || ""}
          </Callout>
        ) : null}
      </Panel>
      <StatusChangeModal pending={pending} setPending={setPending} onConfirm={transition} />
    </>
  );
}
