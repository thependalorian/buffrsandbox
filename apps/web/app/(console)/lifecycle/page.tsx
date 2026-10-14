"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import { downloadCsv } from "../../../lib/csv";
import {
  Button,
  Callout,
  DataTable,
  EmptyState,
  ErrorBanner,
  KpiGrid,
  PageHeader,
  Panel,
  Skeleton,
  StatusBadge,
} from "../../../components/ui";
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
  const { fetchApi } = useApi();
  const router = useRouter();
  const [apps, setApps] = useState<AppRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string>("");
  const [nextStatus, setNextStatus] = useState("SUBMITTED");
  const [rejectionReasons, setRejectionReasons] = useState<Array<{ code: string; label: string }>>([]);
  type Position = { regulator_code: string; regulator_name: string; review_status: string; latest_reason?: string | null };
  const [positions, setPositions] = useState<{ list: Position[]; disagreement: boolean }>({ list: [], disagreement: false });
  const [rejectCode, setRejectCode] = useState("");
  const [rejectText, setRejectText] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [regulatorCode, setRegulatorCode] = useState("BON");
  const [railCode, setRailCode] = useState("AIS");
  const [detail, setDetail] = useState<Record<string, unknown> | null>(null);
  const [activity, setActivity] = useState<unknown>(null);
  const [exitPack, setExitPack] = useState<unknown>(null);
  const [evidencePacks, setEvidencePacks] = useState<
    Array<{ id?: string; title?: string; status?: string; capability_code?: string }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [requirements, setRequirements] = useState<Requirement[]>([]);
  const [reports, setReports] = useState<ProgressReport[]>([]);
  const [reportSections, setReportSections] = useState<ReportSection[]>([]);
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
      setApps([]);
      return;
    }
    setError(null);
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

  async function loadDetail(id: string) {
    setSelected(id);
    const [app, act, pack, reqs, reps, pos] = await Promise.all([
      fetchApi(`/lifecycle/applications/${id}`),
      fetchApi(`/lifecycle/applications/${id}/activity-summary`),
      fetchApi(`/lifecycle/applications/${id}/exit-pack`),
      fetchApi(`/lifecycle/applications/${id}/requirements`),
      fetchApi(`/lifecycle/applications/${id}/progress-reports`),
      fetchApi(`/lifecycle/applications/${id}/supervisor-positions`),
    ]);
    const posData = (pos.ok ? pos.data : {}) as { positions?: Position[]; disagreement?: boolean };
    setPositions({ list: Array.isArray(posData.positions) ? posData.positions : [], disagreement: !!posData.disagreement });
    const reqData = (reqs.ok ? reqs.data : {}) as { requirements?: Requirement[] };
    setRequirements(Array.isArray(reqData.requirements) ? reqData.requirements : []);
    const repData = (reps.ok ? reps.data : {}) as { reports?: ProgressReport[]; required_sections?: ReportSection[] };
    setReports(Array.isArray(repData.reports) ? repData.reports : []);
    setReportSections(Array.isArray(repData.required_sections) ? repData.required_sections : []);
    setDetail(app.ok ? (app.data as Record<string, unknown>) : null);
    setActivity(act.ok ? act.data : null);
    setExitPack(pack.ok ? pack.data : null);
  }

  async function transition() {
    if (!selected) return;
    const r = await fetchApi(`/lifecycle/applications/${selected}/transition`, {
      method: "POST",
      body: JSON.stringify(
        nextStatus === "REJECTED"
          ? { status: nextStatus, reason_code: rejectCode, reason: rejectText }
          : { status: nextStatus, reason: "demo UI" },
      ),
    });
    const tr = (r.data || {}) as { error?: string; missing?: Array<{ label: string }> };
    if (!r.ok || tr.error) {
      setError(
        tr.error === "application_requirements_incomplete"
          ? `${copy.lifecycle.requirementsBlocked} Missing: ${(tr.missing || []).map((m) => m.label).join("; ")}.`
          : tr.error
            ? tr.error.replace(/_/g, " ")
            : r.error || "Transition failed",
      );
      return;
    }
    setMessage(`Transitioned ${selected} → ${nextStatus}`);
    load();
    loadDetail(selected);
  }

  async function requestInfo() {
    if (!selected) return;
    const r = await fetchApi(`/lifecycle/applications/${selected}/request-info`, {
      method: "POST",
      body: JSON.stringify({ note: "More information required before review can continue" }),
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

  // Previously sent dimension names and a 0-1 scale the rubric never used, and read fields the
  // API never returned, so every check showed NOT ELIGIBLE. Now scores the rubric's own
  // dimensions (0-100) and reads passed / weighted_score.
  async function eligibility() {
    if (!selected) return;
    const regulators = ((detail?.regulators as Array<{ code?: string }>) || []).map((x) => x.code);
    const rubric =
      rubrics.find((rb) => rb.regulator_code && regulators.includes(rb.regulator_code)) ||
      rubrics.find((rb) => !rb.regulator_code);
    if (!rubric) {
      setError("No eligibility rubric configured.");
      return;
    }
    const scores = Object.fromEntries(Object.keys(rubric.weights).map((d) => [d, 70]));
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

  async function submitReport(id: string) {
    // Demo submission: fills every required section with a placeholder so the flow runs end to
    // end. A real participant writes each section.
    const sections = Object.fromEntries(reportSections.filter((x) => x.required).map((x) => [x.code, "Demo entry"]));
    const r = await fetchApi(`/lifecycle/progress-reports/${id}/submit`, {
      method: "POST",
      body: JSON.stringify({ sections, complaints_count: 0 }),
    });
    const d = (r.data || {}) as { error?: string };
    if (!r.ok || d.error) {
      setError(d.error ? d.error.replace(/_/g, " ") : r.error || "Submit failed");
      return;
    }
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
      {message ? <p className="muted">{message}</p> : null}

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
          {
            label: "Applications",
            value: apps.length,
            hint: "Lifecycle queue",
          },
          {
            label: "In testing",
            value: apps.filter((a) => /TEST/i.test(a.status || "")).length,
            hint: "Active governed tests",
          },
          {
            label: "Selected",
            value: selected ? "1" : "0",
            hint: "Action target",
          },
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
        {apps.length === 0 ? (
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
                      <div className="field">
                        <label htmlFor="rejectCode">Reason for refusal</label>
                        <select id="rejectCode" value={rejectCode} onChange={(e) => setRejectCode(e.target.value)}>
                          <option value="">Choose a reason</option>
                          {rejectionReasons.map((r) => (
                            <option key={r.code} value={r.code}>
                              {r.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="field">
                        <label htmlFor="rejectText">Written reasons for the applicant</label>
                        <textarea id="rejectText" value={rejectText} onChange={(e) => setRejectText(e.target.value)} />
                      </div>
                    </>
                  ) : null}
                </div>
                <div className="page-header-actions">
                  <Button onClick={transition}>Transition status</Button>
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
                  <Button variant="ghost" onClick={eligibility}>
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
                    <Button variant="ghost" onClick={requestInfo}>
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

              {positions.list.length > 1 ? (
                <Panel
                  title="Supervisor positions"
                  description="Each supervisor decides independently. The platform computes no combined verdict and names no lead supervisor."
                >
                  {positions.disagreement ? (
                    <Callout title="Different positions" tone="warn">The assigned supervisors hold different positions. Each decision stands on its own.</Callout>
                  ) : null}
                  <DataTable
                    columns={["Supervisor", "Position", "Latest recorded reason"]}
                    rows={positions.list.map((p) => [
                      p.regulator_name || p.regulator_code,
                      <StatusBadge key={`pos-${p.regulator_code}`} status={p.review_status} />,
                      p.latest_reason || "none recorded",
                    ])}
                  />
                </Panel>
              ) : null}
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
                          <Button variant="ghost" onClick={() => submitReport(rp.id)}>
                            Submit (demo sections)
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
                <pre className="muted" style={{ whiteSpace: "pre-wrap", fontSize: "0.8rem" }}>
                  {JSON.stringify({ detail, activity, exit_pack: exitPack }, null, 2)}
                </pre>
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
          <DataTable
            columns={["ID", "Title", "Capability", "Status"]}
            rows={evidencePacks.map((p) => [
              p.id || "—",
              p.title || "—",
              p.capability_code || "—",
              <StatusBadge key={p.id} status={p.status || "UNKNOWN"} />,
            ])}
          />
        )}
      </Panel>
      </>
      ) : null}
    </>
  );
}
