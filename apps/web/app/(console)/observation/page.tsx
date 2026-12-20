"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import { downloadCsv } from "../../../lib/csv";
import {
  Button,
  Callout,
  DataTable,
  EmptyState,
  ErrorBanner,
  Field,
  KpiGrid,
  LiveStatus,
  PageHeader,
  Panel,
  Skeleton,
  StatusBadge,
} from "../../../components/ui";
import { RegLensFindingCard } from "../../../components/domain";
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

type LoadState = "loading" | "ready" | "failed";

// Live per-request telemetry across the bank simulator, open banking and marketplace services.
// It refreshes every fifteen seconds. Loading, failed and genuinely empty are distinct, and each refresh is announced.
function LiveTelemetry() {
  const { fetchApi } = useApi();
  const t = copy.observationDeck.telemetry;
  const [traces, setTraces] = useState<TelemetryTrace[]>([]);
  const [summary, setSummary] = useState<TelemetrySummary[]>([]);
  const [state, setState] = useState<LoadState>("loading");
  const [announce, setAnnounce] = useState("");
  useEffect(() => {
    let stop = false;
    const pull = async () => {
      const r = await fetchApi("/observation/deck/telemetry");
      if (stop) return;
      if (!r.ok) {
        setState("failed");
        setAnnounce(t.failedAnnounce);
        return;
      }
      const d = r.data as { traces?: TelemetryTrace[]; marketplace_summary?: TelemetrySummary[] };
      setTraces((d.traces || []).slice(0, 15));
      setSummary(d.marketplace_summary || []);
      setState("ready");
      setAnnounce(`${t.updated} ${new Date().toLocaleTimeString()}.`);
    };
    pull();
    const timer = setInterval(pull, 15000);
    return () => {
      stop = true;
      clearInterval(timer);
    };
  }, [fetchApi, t.failedAnnounce, t.updated]);
  return (
    <Panel title={t.title} description={`${t.description} ${t.pollNote}`}>
      <LiveStatus message={announce} />
      {state === "failed" ? <ErrorBanner message={t.failed} /> : null}
      {state === "loading" ? <Skeleton /> : null}
      {summary.length > 0 ? <DataTable caption={t.summaryCaption} columns={[...t.summaryColumns]} rows={summary.map((x) => [x.path, x.requests, `${x.error_percent}%`, `${x.p50_ms} ms`, `${x.p95_ms} ms`])} /> : null}
      {state === "ready" && traces.length === 0 ? <EmptyState title={t.emptyTitle} detail={t.emptyDetail} /> : null}
      {traces.length > 0 ? <DataTable caption={t.tracesCaption} columns={[...t.tracesColumns]} rows={traces.map((x) => [x.service, `${x.method} ${x.path}`, x.status_code, `${x.duration_ms} ms`, x.created_at])} /> : null}
    </Panel>
  );
}

type LegalFormCount = { legal_form: string; label: string; total: number; active: number };

// Reporting by innovator legal form from the identity service (operator and supervisor read scope).
function InnovatorMix() {
  const { fetchApi } = useApi();
  const [rows, setRows] = useState<LegalFormCount[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let stop = false;
    fetchApi("/identity/innovator-profiles/summary").then((r) => {
      if (stop) return;
      if (!r.ok) {
        setFailed(true);
        return;
      }
      setRows((r.data as { by_legal_form?: LegalFormCount[] }).by_legal_form ?? []);
    });
    return () => {
      stop = true;
    };
  }, [fetchApi]);
  return (
    <Panel title={copy.innovatorMix.title} description={copy.innovatorMix.description}>
      {failed ? (
        <ErrorBanner message={copy.observationDeck.sectionFailed} />
      ) : rows === null ? (
        <Skeleton />
      ) : rows.every((r) => r.total === 0) ? (
        <EmptyState title={copy.innovatorMix.empty} detail={copy.innovatorMix.emptyDetail} />
      ) : (
        <DataTable columns={[...copy.innovatorMix.columns]} rows={rows.map((r) => [r.label, r.total, r.active])} />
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
function CohortMeasures({ cohorts, state }: { cohorts: CohortKpi[]; state: LoadState }) {
  const label = (c: string) => (c === "NONE" ? copy.observationDeck.noCohort : c.replace(/_/g, " "));
  return (
    <Panel title={copy.cohortKpis.title} description={copy.cohortKpis.description}>
      {state === "failed" ? (
        <ErrorBanner message={copy.observationDeck.sectionFailed} />
      ) : state === "loading" ? (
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
            c.testing.limit_months ?? copy.observationDeck.notSet,
            c.testing.over_limit,
            c.reports.by_status.LATE ?? 0,
            c.reports.complaints,
          ])}
        />
      )}
    </Panel>
  );
}

type DeckKpis = { total_applications?: number; active_tests?: number };
type DeckApp = { id?: string; status?: string; title?: string };
type Meeting = { id?: string; title?: string; status?: string; scheduled_at?: string };
type Regulator = { id?: string; code?: string; name?: string };

function measureItems(kpis: DeckKpis | null, cohorts: CohortKpi[], cohortState: LoadState) {
  const m = copy.observationDeck.measures;
  const items: Array<{ label: string; value: number; hint: string }> = [];
  if (typeof kpis?.total_applications === "number") items.push({ label: m.applications.label, value: kpis.total_applications, hint: m.applications.hint });
  if (typeof kpis?.active_tests === "number") items.push({ label: m.activeTests.label, value: kpis.active_tests, hint: m.activeTests.hint });
  if (cohortState === "ready" && cohorts.length > 0) {
    if (cohorts.some((c) => c.testing.limit_months !== null)) {
      items.push({ label: m.overLimit.label, value: cohorts.reduce((n, c) => n + c.testing.over_limit, 0), hint: m.overLimit.hint });
    }
    items.push({ label: m.lateReports.label, value: cohorts.reduce((n, c) => n + (c.reports.by_status.LATE ?? 0), 0), hint: m.lateReports.hint });
  }
  return items.slice(0, 4);
}

function HealthSimulationPanel() {
  const { fetchApi } = useApi();
  const [patients, setPatients] = useState<number>(0);
  const [providers, setProviders] = useState<number>(0);
  const [consents, setConsents] = useState<number>(0);
  const [state, setState] = useState<LoadState>("loading");
  useEffect(() => {
    let stop = false;
    (async () => {
      const [p, pr, c] = await Promise.all([
        fetchApi("/health/patients"),
        fetchApi("/health-providers/providers"),
        fetchApi("/health/consents"),
      ]);
      if (stop) return;
      const pd = p.data as { patients?: unknown[] } | null;
      setPatients(Array.isArray(pd?.patients) ? pd!.patients.length : 0);
      const prd = pr.data as { providers?: unknown[] } | null;
      setProviders(Array.isArray(prd?.providers) ? prd!.providers.length : 0);
      const cd = c.data as { consents?: unknown[] } | null;
      setConsents(Array.isArray(cd?.consents) ? cd!.consents.length : 0);
      setState("ready");
    })();
    return () => { stop = true; };
  }, [fetchApi]);
  return (
    <Panel title="Health simulation (synthetic)" description="Synthetic health data metrics. No real patient data.">
      {state === "loading" ? <Skeleton /> : (
        <KpiGrid items={[
          { label: "Synthetic patients", value: patients },
          { label: "Synthetic providers", value: providers },
          { label: "Consent records", value: consents },
        ]} />
      )}
    </Panel>
  );
}

function ObservationPageInner() {
  const { fetchApi, persona } = useApi();
  const od = copy.observationDeck;
  const searchParams = useSearchParams();
  // Deep-link support (e.g. /observation?tab=reglens) opens straight to the RegLens tab.
  const requestedTab = searchParams.get("tab");
  const initialTab = VALID_TABS.includes(requestedTab as DeckTab) ? (requestedTab as DeckTab) : "overview";
  const [tab, setTab] = useState<DeckTab>(initialTab);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [deckState, setDeckState] = useState<LoadState | "forbidden">("loading");
  const [deckError, setDeckError] = useState<string | null>(null);
  const [kpis, setKpis] = useState<DeckKpis | null>(null);
  const [byStatus, setByStatus] = useState<Record<string, number> | null>(null);
  const [applications, setApplications] = useState<DeckApp[]>([]);
  const [cohorts, setCohorts] = useState<CohortKpi[]>([]);
  const [cohortState, setCohortState] = useState<LoadState>("loading");
  const [runs, setRuns] = useState<RunRow[]>([]);
  const [runsState, setRunsState] = useState<LoadState>("loading");
  const [selectedRun, setSelectedRun] = useState<string>("");
  const [findings, setFindings] = useState<Finding[]>([]);
  const [findingsLoading, setFindingsLoading] = useState(false);
  const [queryText, setQueryText] = useState("");
  const [regulatorCode, setRegulatorCode] = useState("BON");
  const [directives, setDirectives] = useState<Directive[]>([]);
  const [directivesState, setDirectivesState] = useState<LoadState>("loading");
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [regulators, setRegulators] = useState<Regulator[]>([]);
  const [directiveBody, setDirectiveBody] = useState("");
  const [directiveAction, setDirectiveAction] = useState<string>(DIRECTIVE_ACTIONS[0]);
  const [directiveRegulatorId, setDirectiveRegulatorId] = useState("");
  const [meetingTitle, setMeetingTitle] = useState("");
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState<string | null>(null);

  const loadDeck = useCallback(async () => {
    setDeckState("loading");
    const r = await fetchApi("/observation/deck");
    if (!r.ok) {
      setDeckState(r.status === 401 || r.status === 403 ? "forbidden" : "failed");
      setDeckError(r.error || copy.gatewayDown);
      return;
    }
    setDeckError(null);
    const data = r.data as { kpis?: DeckKpis & { by_status?: Record<string, number> }; applications?: DeckApp[] };
    setKpis(data.kpis ? { total_applications: data.kpis.total_applications, active_tests: data.kpis.active_tests } : null);
    setByStatus(data.kpis?.by_status ?? null);
    setApplications(Array.isArray(data.applications) ? data.applications : []);
    setDeckState("ready");
  }, [fetchApi]);

  const loadCohorts = useCallback(async () => {
    setCohortState("loading");
    const r = await fetchApi("/observation/deck/cohort-kpis");
    if (!r.ok) {
      setCohortState("failed");
      return;
    }
    setCohorts((r.data as { cohorts?: CohortKpi[] }).cohorts ?? []);
    setCohortState("ready");
  }, [fetchApi]);

  const loadRuns = useCallback(async () => {
    const r = await fetchApi("/buffr-reglens/runs");
    if (!r.ok) {
      setRunsState("failed");
      return;
    }
    const data = r.data as { runs?: RunRow[] };
    setRuns(Array.isArray(data.runs) ? data.runs : []);
    setRunsState("ready");
  }, [fetchApi]);

  const loadRunDetail = useCallback(
    async (id: string) => {
      if (!id) {
        setFindings([]);
        return;
      }
      setFindingsLoading(true);
      const r = await fetchApi(`/buffr-reglens/runs/${id}`);
      setFindingsLoading(false);
      if (!r.ok) {
        setError(r.error || od.sectionFailed);
        return;
      }
      const data = r.data as { findings?: Finding[] };
      setFindings(Array.isArray(data.findings) ? data.findings : []);
    },
    [fetchApi, od.sectionFailed],
  );

  const loadDirectives = useCallback(async () => {
    const [d, m, regs] = await Promise.all([
      fetchApi("/regulators/directives"),
      fetchApi("/regulators/meetings"),
      fetchApi("/regulators"),
    ]);
    if (!d.ok || !m.ok) {
      setDirectivesState("failed");
      setError(d.error || m.error || copy.gatewayDown);
      return;
    }
    setError(null);
    setDirectives(Array.isArray((d.data as { directives?: Directive[] }).directives) ? (d.data as { directives: Directive[] }).directives : []);
    setMeetings(Array.isArray((m.data as { meetings?: Meeting[] }).meetings) ? (m.data as { meetings: Meeting[] }).meetings : []);
    setDirectivesState("ready");
    if (regs.ok) {
      const rr = regs.data as { regulators?: Regulator[] };
      const list = Array.isArray(rr.regulators) ? rr.regulators : Array.isArray(regs.data) ? (regs.data as Regulator[]) : [];
      setRegulators(list);
      setDirectiveRegulatorId((cur) => cur || (list[0]?.id ? String(list[0].id) : ""));
    }
  }, [fetchApi]);

  useEffect(() => {
    loadDeck();
    loadCohorts();
    loadRuns();
  }, [loadDeck, loadCohorts, loadRuns]);

  useEffect(() => {
    if (tab === "directives") loadDirectives();
  }, [tab, loadDirectives]);

  useEffect(() => {
    if (selectedRun) loadRunDetail(selectedRun);
  }, [selectedRun, loadRunDetail]);

  async function startRun() {
    setTouched((t) => ({ ...t, query: true }));
    if (!queryText.trim()) return;
    setBusy("startRun");
    const r = await fetchApi("/buffr-reglens/runs", {
      method: "POST",
      body: JSON.stringify({ query_text: queryText.trim(), mode_code: "FAST", regulator_code: regulatorCode }),
    });
    setBusy(null);
    if (!r.ok) {
      setError(r.error || od.sectionFailed);
      return;
    }
    const data = r.data as { id?: string };
    setNote(`${copy.observationDeck.regLens.runTitle}: ${data.id || ""} ${od.regLens.runAwaiting}`);
    setQueryText("");
    setTouched((t) => ({ ...t, query: false }));
    await loadRuns();
    if (data.id) setSelectedRun(data.id);
  }

  async function hitl(findingId: string, action: string, notes: string) {
    setBusy(`hitl-${findingId}-${action}`);
    const r = await fetchApi(`/buffr-reglens/findings/${findingId}/hitl`, {
      method: "POST",
      body: JSON.stringify({ action, notes: notes || undefined }),
    });
    setBusy(null);
    if (!r.ok) {
      setError(r.error || od.sectionFailed);
      return;
    }
    setNote(`${od.regLens.reviewRecorded} ${action} on ${findingId}.`);
    if (selectedRun) loadRunDetail(selectedRun);
  }

  async function post(path: string, body: unknown, key: string) {
    setBusy(key);
    const r = await fetchApi(path, { method: "POST", body: JSON.stringify(body) });
    setBusy(null);
    if (!r.ok) {
      setError(r.error || od.sectionFailed);
      return false;
    }
    return true;
  }

  async function createDirective() {
    setTouched((t) => ({ ...t, body: true, regulator: true }));
    if (!directiveRegulatorId || !directiveBody.trim()) return;
    const ok = await post("/regulators/directives", { regulator_id: directiveRegulatorId, action: directiveAction, body: directiveBody.trim() }, "createDirective");
    if (!ok) return;
    setDirectiveBody("");
    setTouched((t) => ({ ...t, body: false }));
    loadDirectives();
  }

  async function createMeeting() {
    setTouched((t) => ({ ...t, meeting: true }));
    if (!meetingTitle.trim()) return;
    const ok = await post("/regulators/meetings", { title: meetingTitle.trim(), scheduled_at: new Date(Date.now() + 86400000).toISOString() }, "createMeeting");
    if (!ok) return;
    setMeetingTitle("");
    setTouched((t) => ({ ...t, meeting: false }));
    loadDirectives();
  }

  async function directiveAction2(id: string, verb: "acknowledge" | "close") {
    if (await post(`/regulators/directives/${id}/${verb}`, {}, `${verb}-${id}`)) loadDirectives();
  }

  function exportCaseQueueCsv() {
    downloadCsv(
      `deck-case-queue-${new Date().toISOString().slice(0, 10)}.csv`,
      ["ID", "Title", "Status"],
      applications.map((a) => [a.id || "", a.title || "", a.status || ""]),
    );
  }

  const measures = measureItems(kpis, cohorts, cohortState);
  const statusEntries = byStatus ? Object.entries(byStatus) : [];
  const deckAnnounce = deckState === "ready" ? od.loadedAnnounce : deckState === "loading" ? copy.primitives.loading : "";
  const refresh = () => {
    if (tab === "overview") {
      loadDeck();
      loadCohorts();
      loadRuns();
    }
    if (tab === "reglens") loadRuns();
    if (tab === "directives") loadDirectives();
  };

  return (
    <>
      <PageHeader
        eyebrow={copy.observation.eyebrow}
        title={od.title}
        description={`${od.scopePrefix} ${copy.personas[persona]}. ${od.scopeNote}`}
        actions={<Button variant="ghost" onClick={refresh}>{od.refresh}</Button>}
      />
      <LiveStatus message={deckAnnounce} />
      <Callout title={copy.observation.simulationTitle} tone="info">
        {copy.observation.simulationBody}
      </Callout>
      {error ? <ErrorBanner message={error} /> : null}
      {note ? <p className="muted" role="status">{note}</p> : null}

      <SignalRail
        value={tab}
        onChange={(id) => setTab(id as DeckTab)}
        items={[
          { id: "overview", label: od.tabs.overview, badge: deckState === "ready" ? applications.length : undefined },
          { id: "reglens", label: od.tabs.reglens, badge: runsState === "ready" ? runs.length : undefined },
          { id: "directives", label: od.tabs.directives, badge: directivesState === "ready" ? directives.length : undefined },
        ]}
      >
        {tab === "overview" && deckState === "loading" ? (
          <Panel title={od.loadingTitle}>
            <Skeleton width="60%" />
            <Skeleton />
            <Skeleton width="80%" />
          </Panel>
        ) : null}

        {tab === "overview" && deckState === "forbidden" ? (
          <Panel>
            <EmptyState title={od.noAccessTitle} detail={od.noAccessBody} />
          </Panel>
        ) : null}

        {tab === "overview" && deckState === "failed" ? (
          <Panel title={od.unavailableTitle}>
            <ErrorBanner message={deckError || copy.gatewayDown} />
          </Panel>
        ) : null}

        {tab === "overview" && deckState === "ready" ? (
          <>
            <HealthSimulationPanel />
            <Panel title={od.measuresTitle} description={od.measuresNote}>
              {measures.length === 0 ? <EmptyState title={od.measuresNoneTitle} detail={od.measuresNoneDetail} /> : <KpiGrid items={measures} />}
            </Panel>

            <Panel
              title={od.queueTitle}
              description={od.queueDescription}
              actions={
                <Button variant="ghost" onClick={exportCaseQueueCsv}>
                  {od.exportCsv}
                </Button>
              }
            >
              {applications.length === 0 ? (
                <EmptyState title={od.queueEmptyTitle} detail={od.queueEmptyDetail} />
              ) : (
                <DataTable
                  caption={od.queueCaption}
                  columns={["ID", "Title", "Status"]}
                  rows={applications.map((a) => [
                    a.id ?? copy.observation.notAvailable,
                    a.title ?? copy.observation.notAvailable,
                    <StatusBadge key={a.id} status={a.status || "UNKNOWN"} />,
                  ])}
                />
              )}
            </Panel>

            <Panel title={od.regLensTitle} description={od.regLensBody}>
              {runsState === "loading" ? <p className="muted">{od.regLensLoading}</p> : null}
              {runsState === "failed" ? <p className="muted">{od.regLensUnavailable}</p> : null}
              {runsState === "ready" ? <p>{od.regLensRuns}: <strong>{runs.length}</strong></p> : null}
              <Button variant="ghost" onClick={() => setTab("reglens")}>{od.regLensOpen}</Button>
            </Panel>

            <details className="panel">
              <summary>{od.statusSummary}</summary>
              {statusEntries.length === 0 ? (
                <EmptyState title={od.statusEmptyTitle} />
              ) : (
                <DataTable caption={od.statusCaption} columns={["Status", "Count"]} rows={statusEntries.map(([s, n]) => [<StatusBadge key={s} status={s} />, String(n)])} />
              )}
            </details>
            <details className="panel">
              <summary>{od.evidenceSummary}</summary>
              <p>{copy.observation.humanReviewBody}</p>
              <p>{copy.observation.evidenceBody}</p>
            </details>
          </>
        ) : null}

        {tab === "reglens" ? (
          <>
            <Panel title={od.regLens.runTitle} description={od.regLens.runDescription}>
              <div className="form-row cols-2">
                <Field id="rq" label={od.regLens.query} hint={od.regLens.queryHint} required error={touched.query && !queryText.trim() ? od.regLens.queryRequired : undefined}>
                  <input id="rq" value={queryText} onChange={(e) => setQueryText(e.target.value)} />
                </Field>
                <Field id="rr" label={od.regLens.regulatorCode}>
                  <select id="rr" value={regulatorCode} onChange={(e) => setRegulatorCode(e.target.value)}>
                    {["BON", "NAMFISA", "CRAN"].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </Field>
              </div>
              <Button onClick={startRun} disabled={busy === "startRun"}>
                {busy === "startRun" ? od.regLens.starting : od.regLens.start}
              </Button>
            </Panel>

            <CohortMeasures cohorts={cohorts} state={cohortState} />
            <InnovatorMix />
            <LiveTelemetry />
            <Panel title={od.regLens.runsTitle} description={od.regLens.runsDescription}>
              {runsState === "loading" ? (
                <Skeleton />
              ) : runsState === "failed" ? (
                <ErrorBanner message={od.regLensUnavailable} />
              ) : runs.length === 0 ? (
                <EmptyState title={od.regLens.runsEmpty} />
              ) : (
                <DataTable
                  caption={od.regLens.runsCaption}
                  columns={["ID", "Regulator", "Mode", "Status", "Open"]}
                  rows={runs.map((run) => [
                    run.id,
                    run.regulator_code ?? copy.observation.notAvailable,
                    run.mode_code ?? copy.observation.notAvailable,
                    <StatusBadge key={run.id} status={run.status || "UNKNOWN"} />,
                    <Button key={`o-${run.id}`} variant="ghost" onClick={() => setSelectedRun(run.id)}>
                      Findings
                    </Button>,
                  ])}
                />
              )}
            </Panel>

            <Panel title={od.regLens.findingsTitle} description={selectedRun ? `Run ${selectedRun}` : od.regLens.findingsPick}>
              {!selectedRun ? (
                <EmptyState title={od.regLens.noRun} />
              ) : findingsLoading ? (
                <Skeleton />
              ) : findings.length === 0 ? (
                <EmptyState title={copy.primitives.finding.empty} detail={copy.primitives.finding.emptyDetail} />
              ) : (
                <div className="resource-card-grid">
                  {findings.map((f) => (
                    <RegLensFindingCard
                      key={f.id}
                      finding={f}
                      busy={busy?.startsWith(`hitl-${f.id}-`) ? busy : null}
                      onReview={(action, notes) => hitl(f.id, action, notes)}
                    />
                  ))}
                </div>
              )}
            </Panel>
          </>
        ) : null}

        {tab === "directives" ? (
          <>
            <Panel title={od.directive.createTitle} description={od.directive.createDescription}>
              <div className="form-row cols-2">
                <Field id="dr" label={od.directive.regulator} required error={touched.regulator && !directiveRegulatorId ? od.directive.regulatorRequired : undefined}>
                  <select id="dr" value={directiveRegulatorId} onChange={(e) => setDirectiveRegulatorId(e.target.value)}>
                    {regulators.map((r) => (
                      <option key={r.id} value={r.id}>{r.code || r.name || r.id}</option>
                    ))}
                  </select>
                </Field>
                <Field id="da" label={od.directive.action}>
                  <select id="da" value={directiveAction} onChange={(e) => setDirectiveAction(e.target.value)}>
                    {DIRECTIVE_ACTIONS.map((a) => (
                      <option key={a} value={a}>{a}</option>
                    ))}
                  </select>
                </Field>
              </div>
              <Field id="db" label={od.directive.body} hint={od.directive.bodyHint} required error={touched.body && !directiveBody.trim() ? od.directive.bodyRequired : undefined}>
                <textarea id="db" value={directiveBody} onChange={(e) => setDirectiveBody(e.target.value)} rows={3} />
              </Field>
              <Button onClick={createDirective} disabled={busy === "createDirective"}>
                {busy === "createDirective" ? od.directive.creating : od.directive.create}
              </Button>
            </Panel>

            <Panel title={od.directive.openTitle}>
              {directivesState === "loading" ? (
                <Skeleton />
              ) : directivesState === "failed" ? (
                <ErrorBanner message={od.sectionFailed} />
              ) : directives.length === 0 ? (
                <EmptyState title={od.directive.openEmpty} />
              ) : (
                <DataTable
                  caption={od.directive.openCaption}
                  columns={["Action", "Status", "Body", "Ops"]}
                  rows={directives.map((d) => [
                    d.action ?? copy.observation.notAvailable,
                    <StatusBadge key={d.id} status={d.status || "OPEN"} />,
                    (d.body ?? copy.observation.notAvailable).slice(0, 80),
                    <div key={`ops-${d.id}`} className="page-header-actions">
                      <Button variant="ghost" onClick={() => d.id && directiveAction2(d.id, "acknowledge")} disabled={busy === `acknowledge-${d.id}`}>
                        {busy === `acknowledge-${d.id}` ? "Acknowledging" : "Acknowledge"}
                      </Button>
                      <Button variant="ghost" onClick={() => d.id && directiveAction2(d.id, "close")} disabled={busy === `close-${d.id}`}>
                        {busy === `close-${d.id}` ? "Closing" : "Close"}
                      </Button>
                    </div>,
                  ])}
                />
              )}
            </Panel>

            <Panel title={od.directive.meetingsTitle} description={od.directive.meetingsDescription}>
              <div className="form-row cols-2">
                <Field id="mt" label={od.directive.meetingTitle} required error={touched.meeting && !meetingTitle.trim() ? od.directive.meetingTitleRequired : undefined}>
                  <input id="mt" value={meetingTitle} onChange={(e) => setMeetingTitle(e.target.value)} />
                </Field>
              </div>
              <Button onClick={createMeeting} disabled={busy === "createMeeting"}>
                {busy === "createMeeting" ? od.directive.scheduling : od.directive.schedule}
              </Button>
              <div>
                {directivesState !== "ready" ? null : meetings.length === 0 ? (
                  <EmptyState title={od.directive.meetingsEmpty} />
                ) : (
                  <DataTable
                    caption={od.directive.meetingsCaption}
                    columns={["Title", "Status", "Scheduled"]}
                    rows={meetings.map((m) => [
                      m.title ?? copy.observation.notAvailable,
                      <StatusBadge key={m.id} status={m.status || "SCHEDULED"} />,
                      m.scheduled_at ? new Date(m.scheduled_at).toLocaleString() : copy.observation.notAvailable,
                    ])}
                  />
                )}
              </div>
            </Panel>
          </>
        ) : null}
      </SignalRail>
      <Callout title={copy.observation.humanReviewTitle} tone="info">
        {copy.observation.humanReviewBody}
      </Callout>
      <Callout title={copy.observation.evidenceTitle} tone="info">
        {copy.observation.evidenceBody}
      </Callout>
    </>
  );
}
