"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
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
  Modal,
  PageHeader,
  Panel,
  ReasonModal,
  ReturnLink,
  Skeleton,
  StatusBadge,
} from "../../../components/ui";
import {
  EvidenceCard,
  ExitEvidencePanel,
  type ExitPack,
  type RecordedDecision,
  RegulatorDecisionPanel,
  type SupervisorPosition,
  WorkspaceStatusCard,
  type WorkspaceForCard,
} from "../../../components/domain";
import { PipelineBoard } from "../../../components/layouts/PipelineBoard";

type AppRow = {
  id?: string;
  title?: string;
  status?: string;
  track?: string;
};

type Requirement = { code: string; label: string; required: boolean; status?: string | null; regulator_code?: string };
type ProgressReport = { id: string; report_type_code: string; status: string; due_at: string; submitted_at?: string | null };
type ReportSection = { code: string; label: string; required: boolean };
type OnwardPath = { code: string; label: string };
type Rubric = { name: string; regulator_code: string | null; weights: Record<string, number> };

// Real lifecycle stage order (sandbox-lifecycle-service's status domain) —
// PipelineBoard's columns, shared with the "Next status" select below so
// the two never drift. DRAFT included even though it's not a valid
// transition target (apply/page.tsx's own default status) — without it, a
// just-created application would be invisible on this board.
const LIFECYCLE_STAGES = [
  "DRAFT",
  "SUBMITTED",
  "UNDER_REVIEW",
  "SELECTED",
  "AGREEMENT",
  "TESTING",
  "REPORTING",
  "EXITED",
];

export default function LifecyclePage() {
  return (
    <Suspense fallback={null}>
      <LifecyclePageInner />
    </Suspense>
  );
}

function LifecyclePageInner() {
  const { fetchApi, role } = useApi();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [apps, setApps] = useState<AppRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string>("");
  const [nextStatus, setNextStatus] = useState("SUBMITTED");
  const [rejectionReasons, setRejectionReasons] = useState<Array<{ code: string; label: string }>>([]);
  const [positions, setPositions] = useState<{ list: SupervisorPosition[]; disagreement: boolean }>({ list: [], disagreement: false });
  const [decisions, setDecisions] = useState<RecordedDecision[]>([]);
  const [appWorkspaces, setAppWorkspaces] = useState<WorkspaceForCard[]>([]);
  const [rejectCode, setRejectCode] = useState("");
  const [rejectText, setRejectText] = useState("");
  const [changeReason, setChangeReason] = useState("");
  const [infoModal, setInfoModal] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [regulatorCode, setRegulatorCode] = useState("BON");
  const [railCode, setRailCode] = useState("AIS");
  const [decisionInstrument, setDecisionInstrument] = useState("");
  const [decisionReason, setDecisionReason] = useState("");
  const [decisionCode, setDecisionCode] = useState("LETTER_OF_NO_OBJECTION");
  const [detail, setDetail] = useState<Record<string, unknown> | null>(null);
  const [activity, setActivity] = useState<unknown>(null);
  const [exitPack, setExitPack] = useState<ExitPack | null>(null);
  const [exitError, setExitError] = useState<string | null>(null);
  const [evidencePacks, setEvidencePacks] = useState<
    Array<{ id?: string; title?: string; status?: string; capability_code?: string }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [appsFailed, setAppsFailed] = useState(false);
  const [eligDraft, setEligDraft] = useState<{ rubric: Rubric; scores: Record<string, string>; touched: boolean } | null>(null);
  const [rejectTouched, setRejectTouched] = useState(false);
  const [reportTouched, setReportTouched] = useState(false);
  const cs = copy.consoleStates.lifecycle;
  const [requirements, setRequirements] = useState<Requirement[]>([]);
  const [reports, setReports] = useState<ProgressReport[]>([]);
  const [reportSections, setReportSections] = useState<ReportSection[]>([]);
  const [reportDraft, setReportDraft] = useState<{ id: string; sections: Record<string, string>; complaints: string } | null>(null);
  const [onwardPaths, setOnwardPaths] = useState<OnwardPath[]>([]);
  const [onwardPath, setOnwardPath] = useState("PILOT");
  const [rubrics, setRubrics] = useState<Rubric[]>([]);

  const load = useCallback(async () => {
    const [appsR, evidR, pathsR, rubricsR] = await Promise.all([
      fetchApi("/lifecycle/applications"),
      fetchApi("/lifecycle/evidence-packs"),
      fetchApi("/lifecycle/exit-onward-paths"),
      fetchApi("/lifecycle/eligibility-rubrics"),
    ]);
    if (pathsR.ok) {
      const p = pathsR.data as { onward_paths?: OnwardPath[] };
      setOnwardPaths(Array.isArray(p.onward_paths) ? p.onward_paths : []);
    }
    if (rubricsR.ok) {
      const rb = rubricsR.data as { rubrics?: Rubric[] };
      setRubrics(Array.isArray(rb.rubrics) ? rb.rubrics : []);
    }
    setLoading(false);
    if (!appsR.ok) {
      setError(appsR.error || copy.gatewayDown);
      setAppsFailed(true);
      setApps([]);
      return;
    }
    setError(null);
    setAppsFailed(false);
    const data = appsR.data as { applications?: AppRow[] };
    setApps(Array.isArray(data.applications) ? data.applications : []);
    if (evidR.ok) {
      const e = evidR.data as {
        packs?: Array<{ id?: string; title?: string; status?: string; capability_code?: string }>;
      };
      setEvidencePacks(Array.isArray(e.packs) ? e.packs : []);
    }
  }, [fetchApi]);

  useEffect(() => {
    load();
    fetchApi("/lifecycle/application-rejection-reasons").then((r) => {
      const d = (r.data || {}) as { reasons?: Array<{ code: string; label: string }> };
      setRejectionReasons(Array.isArray(d.reasons) ? d.reasons : []);
    });
  }, [load, fetchApi]);

  useEffect(() => {
    const deep = searchParams.get("id");
    if (!deep || loading) return;
    if (selected === deep) return;
    // List is org-scoped; an assigned regulator may not see the app there. Detail enforces access.
    void loadDetail(deep);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- deep-link once per id; selected guard prevents loops
  }, [searchParams, loading, selected]);

  async function loadDetail(id: string) {
    setSelected(id);
    const [app, act, pack, reqs, reps, pos, dec, ws] = await Promise.all([
      fetchApi(`/lifecycle/applications/${id}`),
      fetchApi(`/lifecycle/applications/${id}/activity-summary`),
      fetchApi(`/lifecycle/applications/${id}/exit-pack`),
      fetchApi(`/lifecycle/applications/${id}/requirements`),
      fetchApi(`/lifecycle/applications/${id}/progress-reports`),
      fetchApi(`/lifecycle/applications/${id}/supervisor-positions`),
      fetchApi(`/lifecycle/applications/${id}/regulator-decisions`),
      fetchApi(`/workspaces?application_id=${encodeURIComponent(id)}`),
    ]);
    const decData = (dec.ok ? dec.data : {}) as { decisions?: RecordedDecision[] };
    setDecisions(Array.isArray(decData.decisions) ? decData.decisions : []);
    const wsData = (ws.ok ? ws.data : {}) as { workspaces?: WorkspaceForCard[] };
    setAppWorkspaces(Array.isArray(wsData.workspaces) ? wsData.workspaces : []);
    const posData = (pos.ok ? pos.data : {}) as { positions?: SupervisorPosition[]; disagreement?: boolean };
    setPositions({ list: Array.isArray(posData.positions) ? posData.positions : [], disagreement: !!posData.disagreement });
    const reqData = (reqs.ok ? reqs.data : {}) as { requirements?: Requirement[] };
    setRequirements(Array.isArray(reqData.requirements) ? reqData.requirements : []);
    const repData = (reps.ok ? reps.data : {}) as { reports?: ProgressReport[]; required_sections?: ReportSection[] };
    setReports(Array.isArray(repData.reports) ? repData.reports : []);
    setReportSections(Array.isArray(repData.required_sections) ? repData.required_sections : []);
    setDetail(app.ok ? (app.data as Record<string, unknown>) : null);
    setActivity(act.ok ? act.data : null);
    setExitPack(pack.ok ? (pack.data as ExitPack) : null);
    setExitError(pack.ok ? null : pack.error || copy.primitives.exit.failed);
  }

  async function transition() {
    if (!selected) return;
    if (nextStatus === "REJECTED") {
      setRejectTouched(true);
      if (!rejectCode || !rejectText.trim()) return;
    } else if (!changeReason.trim()) {
      return;
    }
    const r = await fetchApi(`/lifecycle/applications/${selected}/transition`, {
      method: "POST",
      body: JSON.stringify(
        nextStatus === "REJECTED"
          ? { status: nextStatus, reason_code: rejectCode, reason: rejectText }
          : { status: nextStatus, reason: changeReason.trim() },
      ),
    });
    const tr = (r.data || {}) as { error?: string; missing?: Array<{ label: string }> };
    if (!r.ok || tr.error) {
      setError(
        tr.error === "application_requirements_incomplete"
          ? `${copy.lifecycle.requirementsBlocked} Missing: ${(tr.missing || []).map((m) => m.label).join("; ")}.`
          : tr.error === "innovator_profile_required"
            ? copy.lifecycle.profileRequired
            : tr.error
              ? tr.error.replace(/_/g, " ")
              : r.error || "Transition failed",
      );
      return;
    }
    setChangeReason("");
    setMessage(`Transitioned ${selected} → ${nextStatus}`);
    load();
    loadDetail(selected);
  }

  async function requestInfo(note: string) {
    if (!selected) return;
    const r = await fetchApi(`/lifecycle/applications/${selected}/request-info`, {
      method: "POST",
      body: JSON.stringify({ note }),
    });
    if (!r.ok) {
      setError(r.error || "Request info failed");
      return;
    }
    setMessage("Requested more information. The SLA clock pauses until it arrives.");
    loadDetail(selected);
  }

  async function markInfoReceived() {
    if (!selected) return;
    const r = await fetchApi(`/lifecycle/applications/${selected}/info-received`, {
      method: "POST",
      body: JSON.stringify({}),
    });
    if (!r.ok) {
      setError(r.error || "Mark info received failed");
      return;
    }
    setMessage("Information received. The SLA clock is running again.");
    loadDetail(selected);
  }

  async function exitCert() {
    if (!selected) return;
    const r = await fetchApi(
      `/lifecycle/applications/${selected}/exit-certificate`,
      {
        method: "POST",
        body: JSON.stringify({ onward_path: onwardPath }),
      },
    );
    const ec = (r.data || {}) as { error?: string };
    if (!r.ok || ec.error) {
      setError(ec.error ? ec.error.replace(/_/g, " ") : r.error || "Exit certificate failed");
      return;
    }
    setMessage(`Exit certificate issued for ${selected}`);
    loadDetail(selected);
  }

  async function createEvidencePack() {
    const r = await fetchApi("/lifecycle/evidence-packs", {
      method: "POST",
      body: JSON.stringify({
        title: `Sandbox pack ${new Date().toISOString().slice(0, 10)}`,
        capability_code: "NPS_FMI",
        nps_2030_theme_code: "TRUST_RESILIENCE",
        legal_basis_summary: "Sandbox human-review evidence. Never a licence",
        items: [
          {
            kind_code: "LEGAL_BASIS",
            title: "Payment System Determination 6 authorisation is outside sandbox auto-approve",
            body: "Exit / evidence packs do not grant PSO/PSP licence",
          },
        ],
      }),
    });
    if (!r.ok) {
      setError(r.error || "Evidence pack create failed");
      return;
    }
    setMessage("Evidence pack DRAFT created (human review required before APPROVED)");
    load();
  }

  async function assignRegulator() {
    if (!selected) return;
    const r = await fetchApi(`/lifecycle/applications/${selected}/regulators`, {
      method: "POST",
      body: JSON.stringify({ regulator_code: regulatorCode }),
    });
    if (!r.ok) {
      setError(r.error || "Assign regulator failed");
      return;
    }
    setMessage(`Assigned ${regulatorCode}`);
    loadDetail(selected);
  }

  async function attachRail() {
    if (!selected) return;
    const r = await fetchApi(
      `/lifecycle/applications/${selected}/rail-products`,
      {
        method: "POST",
        body: JSON.stringify({ rail_code: railCode }),
      },
    );
    if (!r.ok) {
      setError(r.error || "Attach rail failed");
      return;
    }
    setMessage(`Attached rail ${railCode}`);
    loadDetail(selected);
  }

  async function recordRegulatorDecision() {
    if (!selected) return;
    const fromPositions = positions.list.find((p) => p.regulator_code === "BON")?.regulator_id
      ?? positions.list[0]?.regulator_id;
    const fromDetail = ((detail?.regulators as Array<{ regulator_id?: string; code?: string }> | undefined) || [])
      .find((r) => r.code === "BON")?.regulator_id
      ?? ((detail?.regulators as Array<{ regulator_id?: string }> | undefined) || [])[0]?.regulator_id;
    const regulatorId = fromPositions || fromDetail;
    if (!regulatorId) {
      setError("No assigned supervisor on this application");
      return;
    }
    if (!decisionInstrument.trim() || !decisionReason.trim()) {
      setError("Instrument reference and reason are required");
      return;
    }
    const r = await fetchApi(`/lifecycle/applications/${selected}/regulator-decisions`, {
      method: "POST",
      body: JSON.stringify({
        regulator_id: regulatorId,
        decision_type_code: "PROGRAMME_OUTCOME",
        decision_code: decisionCode,
        instrument_ref: decisionInstrument.trim(),
        reason: decisionReason.trim(),
      }),
    });
    if (!r.ok) {
      setError(r.error || "Decision was not recorded");
      return;
    }
    setMessage("Supervisor decision recorded. This is not a licence.");
    setDecisionInstrument("");
    setDecisionReason("");
    loadDetail(selected);
  }

  // The reviewer enters every dimension score. Nothing is pre-filled and the result never assigns a track.
  function openEligibility() {
    if (!selected) return;
    const regulators = ((detail?.regulators as Array<{ code?: string }>) || []).map((x) => x.code);
    const rubric =
      rubrics.find((rb) => rb.regulator_code && regulators.includes(rb.regulator_code)) ||
      rubrics.find((rb) => !rb.regulator_code);
    if (!rubric) {
      setError(cs.eligibilityNoRubric);
      return;
    }
    setEligDraft({ rubric, scores: Object.fromEntries(Object.keys(rubric.weights).map((d) => [d, ""])), touched: false });
  }

  const scoreValid = (v: string) => v.trim() !== "" && Number.isFinite(Number(v)) && Number(v) >= 0 && Number(v) <= 100;

  async function eligibility() {
    if (!selected || !eligDraft) return;
    const { rubric, scores: raw } = eligDraft;
    if (!Object.values(raw).every(scoreValid)) {
      setEligDraft({ ...eligDraft, touched: true });
      return;
    }
    const scores = Object.fromEntries(Object.entries(raw).map(([d, v]) => [d, Number(v)]));
    const qs = rubric.regulator_code ? `?regulator_code=${rubric.regulator_code}` : "";
    const r = await fetchApi(`/lifecycle/applications/${selected}/eligibility-check${qs}`, {
      method: "POST",
      body: JSON.stringify({ scores }),
    });
    const result = (r.data || {}) as { passed?: boolean; weighted_score?: number; rubric_name?: string; error?: string };
    if (!r.ok || result.error) {
      setError(result.error ? result.error.replace(/_/g, " ") : r.error || "Eligibility check failed");
      return;
    }
    setEligDraft(null);
    setMessage(
      `${result.rubric_name}: ${result.passed ? "meets" : "below"} the pass mark (score ${result.weighted_score}). ${copy.lifecycle.eligibilityNote}`,
    );
  }

  async function provideRequirement(code: string) {
    if (!selected) return;
    const r = await fetchApi(`/lifecycle/applications/${selected}/requirements`, {
      method: "POST",
      body: JSON.stringify({ requirement_code: code, storage_uri: `console://${code}` }),
    });
    if (!r.ok) {
      setError(r.error || "Could not record evidence");
      return;
    }
    loadDetail(selected);
  }

  async function scheduleReport(type: "PERIODIC" | "FINAL") {
    if (!selected) return;
    const due = new Date(Date.now() + 30 * 86_400_000).toISOString();
    const r = await fetchApi(`/lifecycle/applications/${selected}/progress-reports`, {
      method: "POST",
      body: JSON.stringify({ report_type_code: type, due_at: due }),
    });
    const d = (r.data || {}) as { error?: string };
    if (!r.ok || d.error) {
      setError(d.error ? d.error.replace(/_/g, " ") : r.error || "Could not schedule report");
      return;
    }
    loadDetail(selected);
  }

  async function submitReport() {
    if (!reportDraft) return;
    const { id, sections, complaints } = reportDraft;
    const blank = reportSections.filter((x) => x.required && !sections[x.code]?.trim());
    if (blank.length > 0) {
      setReportTouched(true);
      setError(`${copy.lifecycle.reportBlank} ${blank.map((x) => x.label).join(", ")}`);
      return;
    }
    const r = await fetchApi(`/lifecycle/progress-reports/${id}/submit`, {
      method: "POST",
      body: JSON.stringify({ sections, complaints_count: Number(complaints) || 0 }),
    });
    const d = (r.data || {}) as { error?: string };
    if (!r.ok || d.error) {
      setError(d.error ? d.error.replace(/_/g, " ") : r.error || "Submit failed");
      return;
    }
    setReportDraft(null);
    if (selected) loadDetail(selected);
  }

  async function reviewReport(id: string, status: "ACCEPTED" | "RETURNED") {
    const r = await fetchApi(`/lifecycle/progress-reports/${id}/review`, {
      method: "POST",
      body: JSON.stringify({ status }),
    });
    if (!r.ok) {
      setError(r.error || "Review failed");
      return;
    }
    if (selected) loadDetail(selected);
  }

  async function testingAgreement() {
    if (!selected) return;
    const r = await fetchApi(
      `/lifecycle/applications/${selected}/testing-agreement`,
      {
        method: "POST",
        body: JSON.stringify({}),
      },
    );
    if (!r.ok) {
      setError(r.error || "Testing agreement failed");
      return;
    }
    setMessage("Testing agreement recorded");
    loadDetail(selected);
  }

  async function logActivity() {
    if (!selected) return;
    const r = await fetchApi(`/lifecycle/applications/${selected}/activity`, {
      method: "POST",
      body: JSON.stringify({
        activity_type: "DEMO_NOTE",
        payload: { source: "web" },
      }),
    });
    if (!r.ok) {
      setError(r.error || "Activity log failed");
      return;
    }
    setMessage("Activity logged");
    loadDetail(selected);
  }

  return (
    <>
      <ReturnLink href="/apply" label={copy.consoleStates.apply.returnLabel} fallback="/apply" />
      <ReasonModal
        open={infoModal}
        title={copy.primitives.reason.infoTitle}
        confirmLabel={copy.primitives.reason.infoConfirm}
        onClose={() => setInfoModal(false)}
        onConfirm={(note) => {
          setInfoModal(false);
          void requestInfo(note);
        }}
      />
      <Modal open={eligDraft !== null} title={cs.eligibilityTitle} onClose={() => setEligDraft(null)}>
        {eligDraft ? (
          <>
            <p className="panel-desc">{cs.eligibilityHelp}</p>
            {Object.keys(eligDraft.rubric.weights).map((d) => (
              <Field key={d} id={`el-${d}`} label={d.replace(/_/g, " ")} required error={eligDraft.touched && !scoreValid(eligDraft.scores[d] ?? "") ? cs.eligibilityScoreRequired : undefined}>
                <input id={`el-${d}`} type="number" min={0} max={100} value={eligDraft.scores[d] ?? ""} onChange={(e) => setEligDraft({ ...eligDraft, scores: { ...eligDraft.scores, [d]: e.target.value } })} />
              </Field>
            ))}
            <Button onClick={eligibility}>{cs.eligibilityRun}</Button>
          </>
        ) : null}
      </Modal>
      <Modal open={reportDraft !== null} title={copy.lifecycle.reportModalTitle} onClose={() => setReportDraft(null)}>
        {reportDraft ? (
          <>
            <p className="panel-desc">{copy.lifecycle.reportModalHelp}</p>
            {reportSections.map((x) => (
              <Field
                key={x.code}
                id={`rs-${x.code}`}
                label={`${x.label}${x.required ? "" : ` (${copy.lifecycle.optional})`}`}
                required={x.required}
                error={reportTouched && x.required && !reportDraft.sections[x.code]?.trim() ? cs.sectionRequired : undefined}
              >
                <textarea
                  id={`rs-${x.code}`}
                  value={reportDraft.sections[x.code] ?? ""}
                  onChange={(e) => setReportDraft({ ...reportDraft, sections: { ...reportDraft.sections, [x.code]: e.target.value } })}
                />
              </Field>
            ))}
            <Field id="rs-complaints" label={copy.lifecycle.complaintsLabel} error={reportDraft.complaints !== "" && !/^\d+$/.test(reportDraft.complaints) ? cs.complaintsInvalid : undefined}>
              <input id="rs-complaints" type="number" min={0} value={reportDraft.complaints} onChange={(e) => setReportDraft({ ...reportDraft, complaints: e.target.value })} />
            </Field>
            <Button onClick={submitReport}>{copy.lifecycle.reportSubmit}</Button>
          </>
        ) : null}
      </Modal>
      <PageHeader
        title="Lifecycle"
        description="Sandbox applications through exit packs. Dual Bank of Namibia and NAMFISA review; Communications Regulatory Authority when rails apply."
        actions={
          <Button variant="ghost" onClick={load}>
            Refresh
          </Button>
        }
      />
      {error ? <ErrorBanner message={error} /> : null}
      {error === copy.lifecycle.profileRequired ? (
        <Button variant="ghost" onClick={() => router.push("/innovator-profile")}>
          {copy.innovatorProfile.openProfile}
        </Button>
      ) : null}
      {message ? <p className="muted" role="status">{message}</p> : null}

      {loading ? (
        <Panel title="Loading lifecycle queue">
          <Skeleton width="50%" />
          <Skeleton />
        </Panel>
      ) : null}

      {!loading ? (
      <>
      <KpiGrid
        items={[
          ...(appsFailed
            ? []
            : [
                { label: cs.measureApplications, value: apps.length, hint: cs.measureApplicationsHint },
                { label: cs.measureTesting, value: apps.filter((a) => /TEST/i.test(a.status || "")).length, hint: cs.measureTestingHint },
              ]),
        ]}
      />

      {/* Custom layout (docs/ux-audit-method.md Part 12/13, batch 1): the
          real job here is "where is this application in the process" — a
          stage-column board matches that directly, unlike the previous
          list+detail split which forced a second look-up step (open a row,
          then read its status in a separate column) to answer the same
          question the board now answers by column placement alone. */}
      <Panel
        title="Applications"
        description="Click a card to act on it below. Open an application under Apply to add one."
      >
        {appsFailed ? (
          <ErrorBanner message={cs.loadFailed} />
        ) : apps.length === 0 ? (
          <EmptyState
            title="No applications"
            detail="Create one under Apply, then refresh."
          />
        ) : (
          <PipelineBoard
            items={apps}
            keyField={(a) => a.id || ""}
            status={(a) => a.status || "UNKNOWN"}
            columns={LIFECYCLE_STAGES}
            selected={(a) => selected === a.id}
            onSelect={(a) => a.id && loadDetail(String(a.id))}
            title={(a) => a.title || a.id || "—"}
            meta={(a) => a.track || "—"}
          />
        )}
      </Panel>

      <div>
          {!selected ? (
            <Panel title="Actions">
              <EmptyState
                title="No application selected"
                detail="Open an application from the board to transition it, assign a regulator, or attach a rail."
              />
            </Panel>
          ) : (
            <>
              <Panel
                title="Actions"
                description="Transitions are append-only. Exit never auto-licences."
              >
                {(() => {
                  const selectedApp = apps.find((a) => a.id === selected);
                  const workspaceEligible = selectedApp
                    ? ["AGREEMENT", "TESTING", "REPORTING", "EXITED"].includes(
                        String(selectedApp.status || ""),
                      )
                    : false;
                  return workspaceEligible ? (
                    <div className="page-header-actions" style={{ marginBottom: "1rem" }}>
                      <Button
                        variant="ghost"
                        onClick={() => router.push(`/workspaces?application_id=${selected}`)}
                      >
                        Open Workspaces for this application →
                      </Button>
                    </div>
                  ) : (
                    <p className="muted" style={{ marginBottom: "1rem" }}>
                      Each application gets workspaces once it reaches AGREEMENT. This page does not
                      create them automatically.
                    </p>
                  );
                })()}
                <div className="form-row cols-2">
                  <div className="field">
                    <label htmlFor="appId">Application id</label>
                    <input id="appId" value={selected} readOnly />
                  </div>
                  <div className="field">
                    <label htmlFor="status">Next status</label>
                    <select
                      id="status"
                      value={nextStatus}
                      onChange={(e) => setNextStatus(e.target.value)}
                    >
                      {LIFECYCLE_STAGES.filter((s) => s !== "DRAFT").map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  {nextStatus === "REJECTED" ? (
                    <>
                      <Field id="rejectCode" label="Reason for refusal" required error={rejectTouched && !rejectCode ? cs.rejectReasonRequired : undefined}>
                        <select id="rejectCode" value={rejectCode} onChange={(e) => setRejectCode(e.target.value)}>
                          <option value="">Choose a reason</option>
                          {rejectionReasons.map((r) => (
                            <option key={r.code} value={r.code}>
                              {r.label}
                            </option>
                          ))}
                        </select>
                      </Field>
                      <Field id="rejectText" label="Written reasons for the applicant" required error={rejectTouched && !rejectText.trim() ? cs.rejectTextRequired : undefined}>
                        <textarea id="rejectText" value={rejectText} onChange={(e) => setRejectText(e.target.value)} />
                      </Field>
                    </>
                  ) : (
                    <Field id="changeReason" label={copy.primitives.reason.label} hint={copy.primitives.reason.hint} required>
                      <textarea id="changeReason" value={changeReason} onChange={(e) => setChangeReason(e.target.value)} />
                    </Field>
                  )}
                </div>
                <div className="page-header-actions">
                  <Button onClick={transition} disabled={nextStatus !== "REJECTED" && !changeReason.trim()}>Transition status</Button>
                  <select
                    aria-label={copy.lifecycle.exitPathLabel}
                    value={onwardPath}
                    onChange={(e) => setOnwardPath(e.target.value)}
                  >
                    {onwardPaths.map((p) => (
                      <option key={p.code} value={p.code}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                  <Button variant="ghost" onClick={exitCert}>
                    Issue exit certificate
                  </Button>
                  <Button variant="ghost" onClick={openEligibility}>
                    Eligibility check
                  </Button>
                  <Button variant="ghost" onClick={testingAgreement}>
                    Testing agreement
                  </Button>
                  <Button variant="ghost" onClick={logActivity}>
                    Log activity
                  </Button>
                  {detail?.info_requested_at ? (
                    <Button variant="ghost" onClick={markInfoReceived}>
                      Mark info received
                    </Button>
                  ) : (
                    <Button variant="ghost" onClick={() => setInfoModal(true)}>
                      Request more info
                    </Button>
                  )}
                </div>
                <div className="form-row cols-2" style={{ marginTop: "1rem" }}>
                  <div className="field">
                    <label htmlFor="reg">Assign regulator</label>
                    <select
                      id="reg"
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
                  <div className="field">
                    <label htmlFor="rail">Attach rail</label>
                    <input
                      id="rail"
                      value={railCode}
                      onChange={(e) => setRailCode(e.target.value)}
                    />
                  </div>
                </div>
                <div className="page-header-actions">
                  <Button variant="ghost" onClick={assignRegulator}>
                    Assign regulator
                  </Button>
                  <Button variant="ghost" onClick={attachRail}>
                    Attach rail product
                  </Button>
                </div>
              </Panel>

              <Panel title={copy.primitives.decision.title} description={copy.primitives.decision.help}>
                <RegulatorDecisionPanel positions={positions.list} decisions={decisions} disagreement={positions.disagreement} />
                {role === "REGULATOR" ? (
                  <div className="form-row cols-2" style={{ marginTop: "1rem" }}>
                    <Field id="dec-code" label="Decision">
                      <select id="dec-code" value={decisionCode} onChange={(e) => setDecisionCode(e.target.value)}>
                        <option value="LETTER_OF_NO_OBJECTION">Letter of no objection</option>
                        <option value="EXEMPTION">Exemption</option>
                        <option value="DENY_ACCESS">Deny access</option>
                      </select>
                    </Field>
                    <Field id="dec-instrument" label="Instrument reference">
                      <input id="dec-instrument" value={decisionInstrument} onChange={(e) => setDecisionInstrument(e.target.value)} />
                    </Field>
                    <Field id="dec-reason" label="Reason">
                      <input id="dec-reason" value={decisionReason} onChange={(e) => setDecisionReason(e.target.value)} />
                    </Field>
                    <div className="page-header-actions">
                      <Button onClick={recordRegulatorDecision}>Record decision</Button>
                    </div>
                  </div>
                ) : null}
              </Panel>
              <Panel title="Workspaces" description="Workspaces provisioned for this application.">
                {appWorkspaces.length === 0 ? (
                  <EmptyState title={copy.primitives.workspace.empty} detail={copy.primitives.workspace.emptyDetail} />
                ) : (
                  <div className="resource-card-grid">
                    {appWorkspaces.map((w) => (
                      <WorkspaceStatusCard key={w.id} workspace={w} />
                    ))}
                  </div>
                )}
              </Panel>
              <Panel title={copy.lifecycle.requirementsTitle} description={copy.lifecycle.requirementsHelp}>
                {requirements.length === 0 ? (
                  <EmptyState title="No checklist" detail={copy.lifecycle.requirementsEmpty} />
                ) : (
                  <DataTable
                    columns={["Item", "Required", "Evidence", ""]}
                    rows={requirements.map((q) => [
                      q.label,
                      q.required ? "Yes" : "No",
                      <StatusBadge key={`q-${q.code}`} status={q.status || "MISSING"} />,
                      q.status ? (
                        "—"
                      ) : (
                        <Button key={`b-${q.code}`} variant="ghost" onClick={() => provideRequirement(q.code)}>
                          Record evidence
                        </Button>
                      ),
                    ])}
                  />
                )}
              </Panel>

              <Panel title={copy.lifecycle.safeguardsTitle} description={copy.lifecycle.safeguardsHelp}>
                {(() => {
                  const ta = detail?.testing_agreement as Record<string, unknown> | null | undefined;
                  if (!ta) return <EmptyState title="No agreement" detail={copy.lifecycle.safeguardsEmpty} />;
                  const fmt = (v: unknown) => (v == null || v === "" ? "Not set" : String(v));
                  return (
                    <DataTable
                      columns={["Safeguard", "Value"]}
                      rows={[
                        ["Regulator", fmt(ta.regulator_code)],
                        ["Test period", `${fmt(ta.starts_at)} to ${fmt(ta.ends_at)}`],
                        ["Consumer cap", fmt(ta.consumer_cap)],
                        ["Total value cap (NAD)", fmt(ta.total_value_cap)],
                        ["Transaction volume cap", fmt(ta.txn_volume_cap)],
                        ["Report every (days)", fmt(ta.report_frequency_days)],
                        ["Consumer disclosure confirmed", ta.disclosure_confirmed_at ? "Yes" : "No"],
                      ]}
                    />
                  );
                })()}
              </Panel>

              <Panel title={copy.lifecycle.reportsTitle} description={copy.lifecycle.reportsHelp}>
                <div className="page-header-actions" style={{ marginBottom: "0.75rem" }}>
                  <Button variant="ghost" onClick={() => scheduleReport("PERIODIC")}>
                    Schedule periodic report
                  </Button>
                  <Button variant="ghost" onClick={() => scheduleReport("FINAL")}>
                    Schedule final report
                  </Button>
                </div>
                {reports.length === 0 ? (
                  <EmptyState title="No reports" detail={copy.lifecycle.reportsEmpty} />
                ) : (
                  <DataTable
                    columns={["Type", "Due", "Status", ""]}
                    rows={reports.map((rp) => [
                      rp.report_type_code === "FINAL" ? "Final" : "Periodic",
                      new Date(rp.due_at).toLocaleDateString(),
                      <StatusBadge key={`r-${rp.id}`} status={rp.status} />,
                      <span key={`ra-${rp.id}`} className="page-header-actions">
                        {["DUE", "LATE", "RETURNED"].includes(rp.status) ? (
                          <Button variant="ghost" onClick={() => setReportDraft({ id: rp.id, sections: {}, complaints: "0" })}>
                            {copy.lifecycle.reportSubmit}
                          </Button>
                        ) : null}
                        {rp.status === "SUBMITTED" ? (
                          <>
                            <Button variant="ghost" onClick={() => reviewReport(rp.id, "ACCEPTED")}>
                              Accept
                            </Button>
                            <Button variant="ghost" onClick={() => reviewReport(rp.id, "RETURNED")}>
                              Return
                            </Button>
                          </>
                        ) : null}
                      </span>,
                    ])}
                  />
                )}
              </Panel>

              <Panel title="Detail" description={`Application ${selected}`}>
                {detail?.info_requested_at ? (
                  <Callout title="More information requested" tone="warn">
                    A case officer requested more information on{" "}
                    {new Date(String(detail.info_requested_at)).toLocaleString()}. The SLA
                    clock stays paused until the applicant provides it. This state needs action, unlike the
                    generic "pending" status.
                  </Callout>
                ) : null}
                <details>
                  <summary>{cs.detailSummary}</summary>
                  <pre className="muted">{JSON.stringify({ detail, activity }, null, 2)}</pre>
                </details>
              </Panel>
              <Panel title="Exit pack" description="Everything a human reviewer needs to decide on exit.">
                <ExitEvidencePanel pack={exitPack} error={exitError} />
              </Panel>
            </>
          )}
      </div>

      <Panel
        title="Evidence packs (B10)"
        description="Human-review gate artefacts. APPROVED is never a Bank of Namibia, NAMFISA, or Communications Regulatory Authority licence"
      >
        <div className="page-header-actions" style={{ marginBottom: "0.75rem" }}>
          <Button onClick={createEvidencePack}>Create DRAFT pack</Button>
          <Button
            variant="ghost"
            disabled={evidencePacks.length === 0}
            onClick={() =>
              downloadCsv(
                `evidence-packs-${new Date().toISOString().slice(0, 10)}.csv`,
                ["ID", "Title", "Capability", "Status"],
                evidencePacks.map((p) => [
                  p.id || "",
                  p.title || "",
                  p.capability_code || "",
                  p.status || "",
                ]),
              )
            }
          >
            Export CSV
          </Button>
        </div>
        {evidencePacks.length === 0 ? (
          <EmptyState title="No evidence packs" detail="Create a DRAFT pack for financial market infrastructure release gate." />
        ) : (
          <div className="resource-card-grid">
            {evidencePacks.map((p) => (
              <EvidenceCard
                key={p.id}
                title={p.title || p.id || "—"}
                status={p.status || "UNKNOWN"}
                fields={[
                  { label: copy.primitives.evidence.reference, value: p.id || "—" },
                  { label: copy.primitives.evidence.capability, value: p.capability_code || "—" },
                ]}
              />
            ))}
          </div>
        )}
      </Panel>
      </>
      ) : null}
    </>
  );
}
