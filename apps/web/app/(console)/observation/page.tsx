"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import { downloadCsv } from "../../../lib/csv";
import {
  Button,
  DataTable,
  EmptyState,
  ErrorBanner,
  KpiGrid,
  PageHeader,
  Panel,
  Skeleton,
  StatusBadge,
} from "../../../components/ui";
import { SignalRail } from "../../../components/layouts/SignalRail";

const DIRECTIVE_ACTIONS = [
  "INFORMATION_REQUEST",
  "CORRECTIVE_ACTION",
  "WARNING",
  "SUSPENSION_REVIEW",
] as const;

type DeckTab = "overview" | "reglens" | "directives";

type RunRow = {
  id: string;
  regulator_code?: string | null;
  mode_code?: string;
  status?: string;
  query_text?: string;
};

type Finding = {
  id: string;
  title?: string;
  summary?: string;
  status?: string;
};

type Directive = {
  id?: string;
  action?: string;
  status?: string;
  body?: string;
  regulator_id?: string;
};

const VALID_TABS: DeckTab[] = ["overview", "reglens", "directives"];

export default function ObservationPage() {
  return (
    <Suspense fallback={null}>
      <ObservationPageInner />
    </Suspense>
  );
}

// useSearchParams() requires a Suspense boundary above it at build time
// (Next.js static-generation rule) — split into an inner component so the
// outer default export can provide that boundary.
type TelemetrySummary = { path: string; requests: number; error_percent: string; p50_ms: string; p95_ms: string };
type TelemetryTrace = { service: string; method: string; path: string; status_code: number; duration_ms: number; created_at: string };

// Live per-request telemetry across the bank simulator, open banking and marketplace services.
// It refreshes every fifteen seconds, so a case officer sees traffic as it happens.
function LiveTelemetry() {
  const { fetchApi } = useApi();
  const [traces, setTraces] = useState<TelemetryTrace[]>([]);
  const [summary, setSummary] = useState<TelemetrySummary[]>([]);
  useEffect(() => {
    let stop = false;
    const pull = async () => {
      const r = await fetchApi("/observation/deck/telemetry");
      if (stop || !r.ok) return;
      const d = r.data as { traces?: TelemetryTrace[]; marketplace_summary?: TelemetrySummary[] };
      setTraces((d.traces || []).slice(0, 15));
      setSummary(d.marketplace_summary || []);
    };
    pull();
    const t = setInterval(pull, 15000);
    return () => {
      stop = true;
      clearInterval(t);
    };
  }, [fetchApi]);
  return (
    <Panel title="Live telemetry" description="Latest requests and, for marketplace traffic, a rolling summary per path. Refreshes every fifteen seconds.">
      {summary.length > 0 ? (
        <DataTable
          columns={["Marketplace path", "Requests", "Server errors", "Median", "95th percentile"]}
          rows={summary.map((x) => [x.path, x.requests, `${x.error_percent}%`, `${x.p50_ms} ms`, `${x.p95_ms} ms`])}
        />
      ) : null}
      {traces.length === 0 ? (
        <EmptyState title="No requests yet" detail="Traffic appears here as soon as a participant calls a sandbox service." />
      ) : (
        <DataTable
          columns={["Service", "Request", "Status", "Time", "When"]}
          rows={traces.map((t) => [t.service, `${t.method} ${t.path}`, t.status_code, `${t.duration_ms} ms`, t.created_at])}
        />
      )}
    </Panel>
  );
}

type CohortKpi = {
  cohort: string;
  applications: { total: number; active_tests: number };
  testing: { agreements: number; limit_months: number | null; over_limit: number; longest_months: number };
  reports: { by_status: Record<string, number>; complaints: number };
};

// Per-cohort measures from the lifecycle service: how far each cohort's tests have run against the testing limit and how reporting is going.
function CohortMeasures() {
  const { fetchApi } = useApi();
  const [cohorts, setCohorts] = useState<CohortKpi[] | null>(null);
  useEffect(() => {
    let stop = false;
    fetchApi("/observation/deck/cohort-kpis").then((r) => {
      if (stop) return;
      setCohorts(r.ok ? ((r.data as { cohorts?: CohortKpi[] }).cohorts ?? []) : []);
    });
    return () => {
      stop = true;
    };
  }, [fetchApi]);
  const label = (c: string) => (c === "NONE" ? "No cohort" : c.replace(/_/g, " "));
  return (
    <Panel title={copy.cohortKpis.title} description={copy.cohortKpis.description}>
      {cohorts === null ? (
        <Skeleton />
      ) : cohorts.length === 0 ? (
        <EmptyState title={copy.cohortKpis.empty} detail={copy.cohortKpis.emptyDetail} />
      ) : (
        <DataTable
          columns={[...copy.cohortKpis.columns]}
          rows={cohorts.map((c) => [
            label(c.cohort),
            c.applications.total,
            c.applications.active_tests,
            c.testing.agreements,
            c.testing.longest_months,
            c.testing.limit_months ?? "Not set",
            c.testing.over_limit,
            c.reports.by_status.LATE ?? 0,
            c.reports.complaints,
          ])}
        />
      )}
    </Panel>
  );
}

function ObservationPageInner() {
  const { fetchApi } = useApi();
  const searchParams = useSearchParams();
  // Deep-link support (e.g. /observation?tab=reglens) — open straight to the
  // RegLens tab instead of always landing on "overview".
  const requestedTab = searchParams.get("tab");
  const initialTab = VALID_TABS.includes(requestedTab as DeckTab) ? (requestedTab as DeckTab) : "overview";
  const [tab, setTab] = useState<DeckTab>(initialTab);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [kpis, setKpis] = useState({
    total_applications: 0,
    active_tests: 0,
  });
  const [byStatus, setByStatus] = useState<Record<string, number>>({});
  const [applications, setApplications] = useState<
    Array<{ id?: string; status?: string; title?: string }>
  >([]);
  const [runs, setRuns] = useState<RunRow[]>([]);
  const [selectedRun, setSelectedRun] = useState<string>("");
  const [findings, setFindings] = useState<Finding[]>([]);
  const [queryText, setQueryText] = useState("");
  const [regulatorCode, setRegulatorCode] = useState("BON");
  const [directives, setDirectives] = useState<Directive[]>([]);
  const [meetings, setMeetings] = useState<
    Array<{ id?: string; title?: string; status?: string; scheduled_at?: string }>
  >([]);
  const [regulators, setRegulators] = useState<
    Array<{ id?: string; code?: string; name?: string }>
  >([]);
  const [directiveBody, setDirectiveBody] = useState("");
  const [directiveAction, setDirectiveAction] = useState<string>(DIRECTIVE_ACTIONS[0]);
  const [directiveRegulatorId, setDirectiveRegulatorId] = useState("");
  const [meetingTitle, setMeetingTitle] = useState("");
  const [deckLoading, setDeckLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  const loadDeck = useCallback(async () => {
    const r = await fetchApi("/observation/deck");
    setDeckLoading(false);
    if (!r.ok) {
      setError(r.error || copy.gatewayDown);
      return;
    }
    setError(null);
    const data = r.data as {
      kpis?: {
        total_applications?: number;
        active_tests?: number;
        by_status?: Record<string, number>;
      };
      applications?: Array<{ id?: string; status?: string; title?: string }>;
    };
    if (data.kpis) {
      setKpis({
        total_applications: data.kpis.total_applications ?? 0,
        active_tests: data.kpis.active_tests ?? 0,
      });
      setByStatus(data.kpis.by_status || {});
    }
    setApplications(Array.isArray(data.applications) ? data.applications : []);
  }, [fetchApi]);

  const loadRuns = useCallback(async () => {
    const r = await fetchApi("/buffr-reglens/runs");
    if (!r.ok) {
      setError(r.error || copy.gatewayDown);
      return;
    }
    const data = r.data as { runs?: RunRow[] };
    setRuns(Array.isArray(data.runs) ? data.runs : []);
  }, [fetchApi]);

  const loadRunDetail = useCallback(
    async (id: string) => {
      if (!id) {
        setFindings([]);
        return;
      }
      const r = await fetchApi(`/buffr-reglens/runs/${id}`);
      if (!r.ok) {
        setError(r.error || "Run load failed");
        return;
      }
      const data = r.data as { findings?: Finding[] };
      setFindings(Array.isArray(data.findings) ? data.findings : []);
    },
    [fetchApi],
  );

  const loadDirectives = useCallback(async () => {
    const [d, m, regs] = await Promise.all([
      fetchApi("/regulators/directives"),
      fetchApi("/regulators/meetings"),
      fetchApi("/regulators"),
    ]);
    if (!d.ok || !m.ok) {
      setError(d.error || m.error || copy.gatewayDown);
      return;
    }
    setError(null);
    const dd = d.data as { directives?: Directive[] };
    const mm = m.data as {
      meetings?: Array<{
        id?: string;
        title?: string;
        status?: string;
        scheduled_at?: string;
      }>;
    };
    setDirectives(Array.isArray(dd.directives) ? dd.directives : []);
    setMeetings(Array.isArray(mm.meetings) ? mm.meetings : []);
    if (regs.ok) {
      const rr = regs.data as {
        regulators?: Array<{ id?: string; code?: string; name?: string }>;
      };
      const list = Array.isArray(rr.regulators)
        ? rr.regulators
        : Array.isArray(regs.data)
          ? (regs.data as Array<{ id?: string; code?: string; name?: string }>)
          : [];
      setRegulators(list);
      if (!directiveRegulatorId && list[0]?.id) {
        setDirectiveRegulatorId(String(list[0].id));
      }
    }
  }, [fetchApi, directiveRegulatorId]);

  useEffect(() => {
    loadDeck();
  }, [loadDeck]);

  useEffect(() => {
    if (tab === "reglens") loadRuns();
    if (tab === "directives") loadDirectives();
  }, [tab, loadRuns, loadDirectives]);

  useEffect(() => {
    if (selectedRun) loadRunDetail(selectedRun);
  }, [selectedRun, loadRunDetail]);

  async function startRun() {
    setBusy("startRun");
    const r = await fetchApi("/buffr-reglens/runs", {
      method: "POST",
      body: JSON.stringify({
        query_text: queryText || "Bank of Namibia and Communications Regulatory Authority memorandum sludge on unstructured supplementary service data rails",
        mode_code: "FAST",
        regulator_code: regulatorCode,
      }),
    });
    setBusy(null);
    if (!r.ok) {
      setError(r.error || "Run failed");
      return;
    }
    const data = r.data as { id?: string };
    setNote(`Run ${data.id || ""} awaiting human review. Never auto-publishes.`);
    setQueryText("");
    await loadRuns();
    if (data.id) setSelectedRun(data.id);
  }

  async function hitl(findingId: string, action: string) {
    setBusy(`hitl-${findingId}-${action}`);
    const r = await fetchApi(`/buffr-reglens/findings/${findingId}/hitl`, {
      method: "POST",
      body: JSON.stringify({ action, notes: `demo ${action}` }),
    });
    setBusy(null);
    if (!r.ok) {
      setError(r.error || "Human review failed");
      return;
    }
    setNote(`Human review ${action} on ${findingId}`);
    if (selectedRun) loadRunDetail(selectedRun);
  }

  async function createDirective() {
    if (!directiveRegulatorId) {
      setError("Pick a regulator first");
      return;
    }
    setBusy("createDirective");
    const r = await fetchApi("/regulators/directives", {
      method: "POST",
      body: JSON.stringify({
        regulator_id: directiveRegulatorId,
        action: directiveAction,
        body: directiveBody || "Demo directive from Observation Deck",
      }),
    });
    setBusy(null);
    if (!r.ok) {
      setError(r.error || "Directive create failed");
      return;
    }
    setDirectiveBody("");
    loadDirectives();
  }

  async function ackDirective(id: string) {
    setBusy(`ack-${id}`);
    const r = await fetchApi(`/regulators/directives/${id}/acknowledge`, {
      method: "POST",
      body: JSON.stringify({}),
    });
    setBusy(null);
    if (!r.ok) {
      setError(r.error || "Acknowledge failed");
      return;
    }
    loadDirectives();
  }

  async function closeDirective(id: string) {
    setBusy(`close-${id}`);
    const r = await fetchApi(`/regulators/directives/${id}/close`, {
      method: "POST",
      body: JSON.stringify({}),
    });
    setBusy(null);
    if (!r.ok) {
      setError(r.error || "Close failed");
      return;
    }
    loadDirectives();
  }

  async function createMeeting() {
    setBusy("createMeeting");
    const r = await fetchApi("/regulators/meetings", {
      method: "POST",
      body: JSON.stringify({
        title: meetingTitle || "Committee review",
        scheduled_at: new Date(Date.now() + 86400000).toISOString(),
      }),
    });
    setBusy(null);
    if (!r.ok) {
      setError(r.error || "Meeting create failed");
      return;
    }
    setMeetingTitle("");
    loadDirectives();
  }

  function exportCaseQueueCsv() {
    downloadCsv(
      `deck-case-queue-${new Date().toISOString().slice(0, 10)}.csv`,
      ["ID", "Title", "Status"],
      applications.map((a) => [a.id || "", a.title || "", a.status || ""]),
    );
  }

  const statusBucketCount = Object.keys(byStatus).length;
  const statusVolume = Object.values(byStatus).reduce((a, b) => a + b, 0);

  return (
    <>
      <PageHeader
        title="Observation Deck"
        description="Live regulator view for Bank of Namibia, NAMFISA, and Communications Regulatory Authority. Buffr RegLens requires human review and never auto-licences."
        actions={
          <Button
            variant="ghost"
            onClick={() => {
              if (tab === "overview") loadDeck();
              if (tab === "reglens") loadRuns();
              if (tab === "directives") loadDirectives();
            }}
          >
            Refresh
          </Button>
        }
      />
      {error ? <ErrorBanner message={error} /> : null}
      {note ? <p className="muted">{note}</p> : null}

      {/* Custom layout (docs/ux-audit-method.md Part 12/13, batch 1): a
          regulator's real job is "which watched signal needs me right now"
          — a persistent rail (with live counts) matches that better than a
          tab bar, where the other signals' state is invisible until
          clicked. Deep-link contract (?tab=reglens) is unchanged — `tab`/`setTab` still
          drive selection the same way, just through SignalRail's onChange
          instead of Tabs'. */}
      <SignalRail
        value={tab}
        onChange={(id) => setTab(id as DeckTab)}
        items={[
          { id: "overview", label: "Sandbox observation", badge: statusVolume },
          { id: "reglens", label: "Buffr RegLens", badge: findings.length },
          { id: "directives", label: "Directives & meetings", badge: directives.length },
        ]}
      >
      {tab === "overview" && deckLoading ? (
        <Panel title="Loading Observation Deck">
          <Skeleton width="60%" />
          <Skeleton />
          <Skeleton width="80%" />
        </Panel>
      ) : null}

      {tab === "overview" && !deckLoading ? (
        <>
          <KpiGrid
            items={[
              {
                label: "Total applications",
                value: kpis.total_applications,
                hint: "In deck queue",
                trend: {
                  direction: kpis.total_applications > 0 ? "up" : "flat",
                  label:
                    kpis.total_applications > 0
                      ? `${kpis.total_applications} tracked`
                      : "No change",
                },
              },
              {
                label: "Active tests",
                value: kpis.active_tests,
                hint: "Governed testing",
                trend: {
                  direction: kpis.active_tests > 0 ? "up" : "flat",
                  label:
                    kpis.active_tests > 0
                      ? `${kpis.active_tests} live`
                      : "Idle",
                },
              },
              {
                label: "Status buckets",
                value: statusBucketCount,
                hint: "Distinct lifecycle states",
              },
              {
                label: "Status volume",
                value: statusVolume,
                hint: "Sum of by-status counts",
              },
            ]}
          />

          <Panel
            title="By status"
            description="Progressive breakdown into lifecycle buckets."
          >
            {statusBucketCount === 0 ? (
              <EmptyState title="No status breakdown yet" />
            ) : (
              <DataTable
                columns={["Status", "Count"]}
                rows={Object.entries(byStatus).map(([s, n]) => [
                  <StatusBadge key={s} status={s} />,
                  String(n),
                ])}
              />
            )}
          </Panel>

          <Panel
            title="Case queue"
            description="Applications surfaced for Bank of Namibia, NAMFISA, and Communications Regulatory Authority when assigned."
            actions={
              <Button
                variant="ghost"
                onClick={exportCaseQueueCsv}
                disabled={applications.length === 0}
              >
                Export CSV
              </Button>
            }
          >
            {applications.length === 0 ? (
              <EmptyState
                title="No applications in deck"
                detail="When lifecycle applications exist, they surface here for supervisor review."
              />
            ) : (
              <DataTable
                columns={["ID", "Title", "Status"]}
                rows={applications.map((a) => [
                  a.id || "—",
                  a.title || "—",
                  <StatusBadge key={a.id} status={a.status || "UNKNOWN"} />,
                ])}
              />
            )}
          </Panel>
        </>
      ) : null}

      {tab === "reglens" ? (
        <>
          <Panel
            title="Start policy run"
            description="Scaffold runs await human review before any publish. Does not gate Test-in-Sandbox."
          >
            <div className="form-row cols-2">
              <div className="field">
                <label htmlFor="rq">Query</label>
                <input
                  id="rq"
                  value={queryText}
                  onChange={(e) => setQueryText(e.target.value)}
                  placeholder="Policy question"
                />
              </div>
              <div className="field">
                <label htmlFor="rr">Regulator code</label>
                <select
                  id="rr"
                  value={regulatorCode}
                  onChange={(e) => setRegulatorCode(e.target.value)}
                >
                  {["BON", "NAMFISA", "CRAN"].map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <Button onClick={startRun} disabled={busy === "startRun"}>
              {busy === "startRun" ? "Starting…" : "Start run"}
            </Button>
          </Panel>

          <CohortMeasures />
          <LiveTelemetry />
          <Panel title="Runs" description="Buffr RegLens scaffold runs, past and in progress.">
            {runs.length === 0 ? (
              <EmptyState title="No runs yet" />
            ) : (
              <DataTable
                columns={["ID", "Regulator", "Mode", "Status", "Open"]}
                rows={runs.map((run) => [
                  run.id,
                  run.regulator_code || "—",
                  run.mode_code || "—",
                  <StatusBadge key={run.id} status={run.status || "UNKNOWN"} />,
                  <Button
                    key={`o-${run.id}`}
                    variant="ghost"
                    onClick={() => setSelectedRun(run.id)}
                  >
                    Findings
                  </Button>,
                ])}
              />
            )}
          </Panel>

          <Panel
            title="Findings and human review"
            description={
              selectedRun
                ? `Run ${selectedRun}`
                : "Select a run to review findings"
            }
          >
            {!selectedRun ? (
              <EmptyState title="No run selected" />
            ) : findings.length === 0 ? (
              <EmptyState title="No findings on this run" />
            ) : (
              <DataTable
                columns={["Title", "Why flagged", "Human review", "Actions"]}
                rows={findings.map((f) => [
                  f.title || f.id,
                  f.summary || "No summary provided",
                  <StatusBadge
                    key={`h-${f.id}`}
                    status={f.status || "PENDING"}
                  />,
                  <div key={`a-${f.id}`} className="page-header-actions">
                    <Button
                      onClick={() => hitl(f.id, "APPROVE")}
                      disabled={busy === `hitl-${f.id}-APPROVE`}
                    >
                      {busy === `hitl-${f.id}-APPROVE` ? "Approving…" : "Approve"}
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() => hitl(f.id, "REFINE")}
                      disabled={busy === `hitl-${f.id}-REFINE`}
                    >
                      {busy === `hitl-${f.id}-REFINE` ? "Refining…" : "Refine"}
                    </Button>
                    <Button
                      variant="danger"
                      onClick={() => hitl(f.id, "REJECT")}
                      disabled={busy === `hitl-${f.id}-REJECT`}
                    >
                      {busy === `hitl-${f.id}-REJECT` ? "Rejecting…" : "Reject"}
                    </Button>
                  </div>,
                ])}
              />
            )}
          </Panel>
        </>
      ) : null}

      {tab === "directives" ? (
        <>
          <Panel title="Create directive" description="Issue a formal directive to a sandbox participant.">
            <div className="form-row cols-2">
              <div className="field">
                <label htmlFor="dr">Regulator</label>
                <select
                  id="dr"
                  value={directiveRegulatorId}
                  onChange={(e) => setDirectiveRegulatorId(e.target.value)}
                >
                  {regulators.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.code || r.name || r.id}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="da">Action</label>
                <select
                  id="da"
                  value={directiveAction}
                  onChange={(e) => setDirectiveAction(e.target.value)}
                >
                  {DIRECTIVE_ACTIONS.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="field">
              <label htmlFor="db">Body</label>
              <textarea
                id="db"
                value={directiveBody}
                onChange={(e) => setDirectiveBody(e.target.value)}
                rows={3}
              />
            </div>
            <Button onClick={createDirective} disabled={busy === "createDirective"}>
              {busy === "createDirective" ? "Creating…" : "Create directive"}
            </Button>
          </Panel>

          <Panel title="Open directives">
            {directives.length === 0 ? (
              <EmptyState title="No directives" />
            ) : (
              <DataTable
                columns={["Action", "Status", "Body", "Ops"]}
                rows={directives.map((d) => [
                  d.action || "—",
                  <StatusBadge key={d.id} status={d.status || "OPEN"} />,
                  (d.body || "—").slice(0, 80),
                  <div key={`ops-${d.id}`} className="page-header-actions">
                    <Button
                      variant="ghost"
                      onClick={() => d.id && ackDirective(d.id)}
                      disabled={busy === `ack-${d.id}`}
                    >
                      {busy === `ack-${d.id}` ? "Acknowledging…" : "Acknowledge"}
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() => d.id && closeDirective(d.id)}
                      disabled={busy === `close-${d.id}`}
                    >
                      {busy === `close-${d.id}` ? "Closing…" : "Close"}
                    </Button>
                  </div>,
                ])}
              />
            )}
          </Panel>

          <Panel title="Committee meetings" description="Scheduled reviews and their recorded outcomes.">
            <div className="form-row cols-2">
              <div className="field">
                <label htmlFor="mt">Title</label>
                <input
                  id="mt"
                  value={meetingTitle}
                  onChange={(e) => setMeetingTitle(e.target.value)}
                />
              </div>
            </div>
            <Button onClick={createMeeting} disabled={busy === "createMeeting"}>
              {busy === "createMeeting" ? "Scheduling…" : "Schedule meeting"}
            </Button>
            <div style={{ marginTop: "1rem" }}>
              {meetings.length === 0 ? (
                <EmptyState title="No meetings" />
              ) : (
                <DataTable
                  columns={["Title", "Status", "Scheduled"]}
                  rows={meetings.map((m) => [
                    m.title || "—",
                    <StatusBadge key={m.id} status={m.status || "SCHEDULED"} />,
                    m.scheduled_at
                      ? new Date(m.scheduled_at).toLocaleString()
                      : "—",
                  ])}
                />
              )}
            </div>
          </Panel>
        </>
      ) : null}
      </SignalRail>
    </>
  );
}
