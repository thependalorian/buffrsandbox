"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useApi } from "../../../../lib/api";
import { copy } from "../../../../lib/copy";
import { openAppInNewTab, useWorkspaceAppUrl, type WorkspaceAppName } from "../../../../lib/workspace-apps";
import { useInnovatorProfileMissing } from "../../../../lib/use-innovator-profile-gate";
import {
  hasNotebookCompute,
  hasRealCompute,
  hasTerminalCompute,
  idleWarnDue,
} from "../../../../lib/workspace-compute";
import {
  ApiPlaygroundPanel,
  Button,
  Callout,
  ComputeNotProvisioned,
  EmptyState,
  ErrorBanner,
  LoadingState,
  NotebookCellList,
  PageHeader,
  Panel,
  VdiSessionPane,
  type ApiPlaygroundResponse,
} from "../../../../components/ui";
import { WorkspaceShell, type WorkspaceMode } from "../../../../components/workspace-shell";

type Workspace = {
  id?: string;
  status?: string;
  dataset_bundle?: string;
  endpoint_url?: string | null;
  container_id?: string | null;
  terminal_endpoint_url?: string | null;
  notebook_endpoint_url?: string | null;
  notebook_container_id?: string | null;
  idle_timeout_minutes?: number;
  last_active_at?: string;
  idle_warned_at?: string | null;
  application_id?: string | null;
};

const MODES: WorkspaceMode[] = ["vdi", "code", "notebook", "playground"];

function parseMode(raw: string | null): WorkspaceMode | null {
  if (!raw) return null;
  return MODES.includes(raw as WorkspaceMode) ? (raw as WorkspaceMode) : null;
}

export default function WorkspaceDetailPage() {
  return (
    <Suspense fallback={null}>
      <WorkspaceDetailInner />
    </Suspense>
  );
}

function WorkspaceDetailInner() {
  const { fetchApi } = useApi();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const workspaceId = String(params.id || "");

  const [error, setError] = useState<string | null>(null);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [mode, setMode] = useState<WorkspaceMode>("playground");
  const [showFirstRun, setShowFirstRun] = useState(true);
  const [showIdleWarn, setShowIdleWarn] = useState(true);
  const profileMissing = useInnovatorProfileMissing();

  // Each app pane asks for a one-time ticket URL; the ingress turns it into a session for that app host.
  const appsReady = !!workspace && workspace.status === "READY" && hasRealCompute(workspace);
  const ideApp = useWorkspaceAppUrl(fetchApi, workspaceId, "ide", appsReady && mode === "vdi");
  const codeIde = useWorkspaceAppUrl(fetchApi, workspaceId, "ide", appsReady && mode === "code");
  const terminalApp = useWorkspaceAppUrl(fetchApi, workspaceId, "terminal", appsReady && mode === "code" && !!workspace && hasTerminalCompute(workspace));
  const notebookApp = useWorkspaceAppUrl(fetchApi, workspaceId, "notebook", appsReady && mode === "notebook" && !!workspace && hasNotebookCompute(workspace));
  const [tabError, setTabError] = useState<string | null>(null);
  const appError = tabError ?? [ideApp, codeIde, terminalApp, notebookApp].find((a) => a.error)?.error ?? null;
  async function openTab(app: WorkspaceAppName) {
    setTabError(await openAppInNewTab(fetchApi, workspaceId, app));
  }

  const [pgMethod, setPgMethod] = useState("GET");
  const [pgUrl, setPgUrl] = useState("/bank/stats");
  const [pgHeaders, setPgHeaders] = useState("{}");
  const [pgBody, setPgBody] = useState("");
  const [pgSending, setPgSending] = useState(false);
  const [pgResponse, setPgResponse] = useState<ApiPlaygroundResponse | undefined>(undefined);
  const [faultPresetBusy, setFaultPresetBusy] = useState(false);

  const [mlSession, setMlSession] = useState<Record<string, unknown> | null>(null);
  const [mlRun, setMlRun] = useState<Record<string, unknown> | null>(null);
  const [mlBusy, setMlBusy] = useState<"session" | "run" | null>(null);
  const [mlExecCounts, setMlExecCounts] = useState<Record<string, number>>({});
  const [mlExecSeq, setMlExecSeq] = useState(0);

  function markMlExecuted(cellId: string) {
    setMlExecSeq((seq) => {
      const next = seq + 1;
      setMlExecCounts((prev) => ({ ...prev, [cellId]: next }));
      return next;
    });
  }

  function asRecord(data: unknown): Record<string, unknown> {
    return data && typeof data === "object" ? (data as Record<string, unknown>) : {};
  }

  const load = useCallback(async () => {
    const r = await fetchApi(`/workspaces/${workspaceId}`);
    if (!r.ok) {
      setError(r.error || copy.gatewayDown);
      setWorkspace(null);
      return;
    }
    const data = r.data as Workspace & { error?: string };
    if (data.error) {
      setError(String(data.error));
      setWorkspace(null);
      return;
    }
    setError(null);
    setWorkspace(data);
    const fromQuery = parseMode(searchParams.get("mode"));
    if (fromQuery) {
      setMode(fromQuery);
    } else {
      setMode(hasRealCompute(data) ? "vdi" : "playground");
    }
  }, [fetchApi, workspaceId, searchParams]);

  useEffect(() => {
    if (workspaceId) void load();
  }, [load, workspaceId]);

  // Touch heartbeat while shell is open and READY (J165).
  useEffect(() => {
    if (!workspace?.id || workspace.status !== "READY") return;
    let cancelled = false;
    async function touch() {
      const r = await fetchApi(`/workspaces/${workspaceId}/touch`, { method: "POST", body: "{}" });
      if (cancelled || !r.ok) return;
      setWorkspace((prev) =>
        prev
          ? { ...prev, last_active_at: new Date().toISOString(), idle_warned_at: null }
          : prev,
      );
    }
    void touch();
    const t = setInterval(() => void touch(), 60_000);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, [fetchApi, workspace?.id, workspace?.status, workspaceId]);

  async function createMlSession() {
    setMlBusy("session");
    const r = await fetchApi("/ml/sessions", {
      method: "POST",
      body: JSON.stringify({ notebook_profile: "credit-risk-basic" }),
    });
    setMlBusy(null);
    const data = asRecord(r.data);
    if (!r.ok) {
      setError(String(data.error || r.error || "Session create failed"));
      return;
    }
    setMlSession(data);
    setMlRun(null);
    markMlExecuted("ml-session");
  }

  async function runMlNotebook() {
    if (!mlSession?.id) return;
    setMlBusy("run");
    const r = await fetchApi(`/ml/sessions/${mlSession.id}/notebooks/run`, {
      method: "POST",
      body: JSON.stringify({
        notebook_name: "credit-risk-basic",
        input: { features: [0.42, 0.58, 0.61, 0.49, 0.55] },
      }),
    });
    setMlBusy(null);
    const data = asRecord(r.data);
    if (!r.ok) {
      setError(String(data.error || r.error || "Notebook run failed"));
      return;
    }
    setMlRun(data);
    markMlExecuted("ml-run");
  }

  const mlRunOutput = mlRun ? asRecord(mlRun.output) : null;

  async function sendPlaygroundRequest() {
    setPgSending(true);
    const started = performance.now();
    let extraHeaders: Record<string, string> = {};
    try {
      extraHeaders = pgHeaders.trim() ? JSON.parse(pgHeaders) : {};
    } catch {
      // invalid JSON — send without extra headers
    }
    const r = await fetchApi(pgUrl, {
      method: pgMethod,
      headers: extraHeaders,
      body: pgMethod === "GET" || pgMethod === "DELETE" ? undefined : pgBody || undefined,
    });
    setPgResponse({
      status: r.status,
      timeMs: Math.round(performance.now() - started),
      headers: extraHeaders,
      body: r.data,
    });
    setPgSending(false);
  }

  async function loadFaultPreset() {
    setFaultPresetBusy(true);
    const inst = await fetchApi("/institutions");
    const institutions = (inst.data as { institutions?: Array<{ code?: string }> } | null)?.institutions;
    const code = Array.isArray(institutions) ? institutions.find((i) => i.code)?.code : undefined;
    if (!inst.ok || !code) {
      setError(copy.primitives.workspace.faultPresetEmpty);
      setFaultPresetBusy(false);
      return;
    }
    const acc = await fetchApi(`/bank/${encodeURIComponent(code)}/accounts`);
    const accounts = (acc.data as { accounts?: Array<{ id: string; error_behavior?: string | null }> } | null)
      ?.accounts;
    const fault = Array.isArray(accounts) ? accounts.find((a) => a.error_behavior) : undefined;
    setFaultPresetBusy(false);
    if (!fault?.id) {
      setError(copy.primitives.workspace.faultPresetEmpty);
      return;
    }
    setPgMethod("GET");
    setPgUrl(`/bank/${encodeURIComponent(code)}/accounts/${encodeURIComponent(fault.id)}/balances`);
    setError(null);
  }

  function onModeChange(next: WorkspaceMode) {
    setMode(next);
    router.replace(`/workspaces/${workspaceId}?mode=${next}`);
  }

  if (!workspace) {
    return (
      <>
        <PageHeader
          title="Workspace"
          description={workspaceId}
          actions={
            <Button variant="ghost" onClick={() => router.push("/workspaces")}>
              {copy.primitives.workspace.backToList}
            </Button>
          }
        />
        {error ? <ErrorBanner message={error} /> : <LoadingState label={copy.primitives.loading} />}
      </>
    );
  }

  const compute = hasRealCompute(workspace);
  const notebookLive = hasNotebookCompute(workspace);
  const terminalLive = hasTerminalCompute(workspace);
  const warnIdle = showIdleWarn && idleWarnDue(workspace);

  return (
    <>
      <PageHeader
        eyebrow="Innovator workspace"
        title="Workspace"
        description={
          compute
            ? copy.primitives.workspace.panelWithCompute
            : copy.primitives.workspace.panelWithoutCompute
        }
        actions={
          <Button variant="ghost" onClick={() => router.push("/workspaces")}>
            {copy.primitives.workspace.backToList}
          </Button>
        }
      />
      <Callout title={copy.workspaceFidelity.syntheticTitle} tone="warn">
        {copy.workspaceFidelity.syntheticBody}
      </Callout>
      {error ? <ErrorBanner message={error} /> : null}

      {profileMissing ? (
        <Callout title={copy.primitives.workspace.profileMissingTitle} tone="warn">
          <p style={{ marginTop: 0 }}>{copy.primitives.workspace.profileMissingDetail}</p>
          <Button variant="ghost" onClick={() => router.push("/innovator-profile")}>
            {copy.primitives.workspace.profileMissingAction}
          </Button>
        </Callout>
      ) : null}

      {warnIdle ? (
        <Callout title={copy.primitives.workspace.idleWarnTitle} tone="warn">
          <p style={{ marginTop: 0 }}>{copy.primitives.workspace.idleWarnDetail}</p>
          <Button variant="ghost" onClick={() => setShowIdleWarn(false)}>
            {copy.primitives.workspace.idleWarnDismiss}
          </Button>
        </Callout>
      ) : null}

      <Panel title={`Workspace ${String(workspace.id).slice(0, 8)}`}>
        {showFirstRun ? (
          <Callout title={copy.primitives.workspace.firstRunTitle} tone="info">
            <p style={{ marginTop: 0 }}>
              {compute
                ? copy.primitives.workspace.firstRunWithCompute
                : copy.primitives.workspace.firstRunWithoutCompute}
            </p>
            <Button variant="ghost" onClick={() => setShowFirstRun(false)}>
              {copy.primitives.workspace.firstRunDismiss}
            </Button>
          </Callout>
        ) : null}

        <WorkspaceShell
          workspaceId={String(workspace.id)}
          status={workspace.status || "UNKNOWN"}
          mode={mode}
          onModeChange={onModeChange}
          idleTimeoutMinutes={workspace.idle_timeout_minutes}
          lastActiveAt={workspace.last_active_at}
          vdiAvailable={compute}
          notebookAvailable={notebookLive}
        >
          {mode === "vdi" ? (
            <VdiSessionPane
              sessionName={String(workspace.id)}
              connectionState={
                workspace.status === "READY" && compute
                  ? "connected"
                  : workspace.status === "READY"
                    ? "provisioning"
                    : "disconnected"
              }
              endpointUrl={ideApp.url}
            />
          ) : null}

          {compute && workspace.status === "READY" ? (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <Button variant="ghost" onClick={() => void openTab("ide")}>{copy.primitives.workspace.openEditorTab}</Button>
              {terminalLive ? <Button variant="ghost" onClick={() => void openTab("terminal")}>{copy.primitives.workspace.openTerminalTab}</Button> : null}
              {notebookLive ? <Button variant="ghost" onClick={() => void openTab("notebook")}>{copy.primitives.workspace.openNotebookTab}</Button> : null}
            </div>
          ) : null}
          {appError ? <ErrorBanner message={`${copy.primitives.workspace.appSessionFailed} (${appError})`} /> : null}

          {mode === "code" && compute && workspace.status === "READY" && codeIde.url ? (
            <div className="workspace-code-split" style={{ display: "grid", gridTemplateRows: "1fr 240px", gap: 8 }}>
              <iframe
                src={codeIde.url}
                title={`${workspace.id} code-server editor`}
                className="vdi-session-iframe"
                style={{ width: "100%", height: 400, border: 0 }}
              />
              {terminalLive && terminalApp.url ? (
                <iframe
                  src={terminalApp.url}
                  title={`${workspace.id} ttyd terminal`}
                  style={{ width: "100%", height: 240, border: 0 }}
                />
              ) : (
                <EmptyState
                  title={copy.primitives.workspace.codeTerminalTitle}
                  detail={copy.primitives.workspace.codeTerminalMissing}
                />
              )}
            </div>
          ) : null}
          {mode === "code" && !(compute && workspace.status === "READY") ? (
            <ComputeNotProvisioned mode="Code" />
          ) : null}

          {mode === "notebook" && notebookLive && notebookApp.url ? (
            <>
              <Callout title={copy.primitives.workspace.notebookTitle} tone="info">
                {copy.primitives.workspace.notebookBodyJupyter}
              </Callout>
              <iframe
                src={notebookApp.url}
                title={`${workspace.id} JupyterLab`}
                style={{ width: "100%", height: 560, border: 0 }}
              />
            </>
          ) : null}
          {mode === "notebook" && !notebookLive ? (
            <div className="code-editor-preview-disclosure">
              <Callout title={copy.primitives.workspace.notebookTitle} tone="info">
                {copy.primitives.workspace.notebookBodyStandin}
              </Callout>
              <div className="env-viewport">
                <div className="env-viewport-titlebar">
                  <span className="env-viewport-dot" />
                  {copy.primitives.workspace.notebookStandinHeading}
                </div>
                <NotebookCellList
                  ready
                  kernelLabel={mlSession ? `Session ${String(mlSession.id).slice(0, 8)}` : "No session"}
                  kernelStatus={mlSession ? String(mlSession.status || "READY") : "IDLE"}
                  cells={[
                    {
                      id: "ml-intro",
                      kind: "markdown",
                      content: (
                        <>
                          <strong>credit-risk-basic</strong> is a structured notebook stand-in over a fixed labeled
                          calibration set, run in Postgres.
                        </>
                      ),
                    },
                    {
                      id: "ml-session-cell",
                      kind: "code",
                      content: (
                        <>session = ml_sandbox.create_session(notebook_profile=&quot;credit-risk-basic&quot;)</>
                      ),
                      runLabel: mlSession ? "Re-create session" : "Create session",
                      running: mlBusy === "session",
                      executionCount: mlExecCounts["ml-session"],
                      onRun: () => void createMlSession(),
                      output: mlSession ? (
                        <>
                          {String(mlSession.status || "READY")}
                          {"\n"}
                          {JSON.stringify(mlSession, null, 2)}
                        </>
                      ) : undefined,
                    },
                    {
                      id: "ml-run-cell",
                      kind: "code",
                      content: (
                        <>run = session.run(&quot;credit-risk-basic&quot;, features=[0.42, 0.58, 0.61, 0.49, 0.55])</>
                      ),
                      runLabel: "Run notebook",
                      running: mlBusy === "run",
                      executionCount: mlExecCounts["ml-run"],
                      onRun: () => void runMlNotebook(),
                      output: mlRunOutput ? (
                        <>
                          prediction: {String(mlRunOutput.prediction || "—")} (score{" "}
                          {String(mlRunOutput.prediction_score ?? "—")})
                          {"\n"}
                          model: {String(mlRunOutput.model_version || "—")}
                        </>
                      ) : undefined,
                    },
                  ]}
                />
              </div>
            </div>
          ) : null}

          {mode === "playground" ? (
            <ApiPlaygroundPanel
              method={pgMethod}
              url={pgUrl}
              onMethodChange={setPgMethod}
              onUrlChange={setPgUrl}
              headers={pgHeaders}
              onHeadersChange={setPgHeaders}
              body={pgBody}
              onBodyChange={setPgBody}
              onSend={sendPlaygroundRequest}
              response={pgResponse}
              sending={pgSending}
              onLoadFaultPreset={() => void loadFaultPreset()}
              faultPresetBusy={faultPresetBusy}
            />
          ) : null}
        </WorkspaceShell>
      </Panel>
      <Callout title={copy.workspaceFidelity.evidenceTitle} tone="info">
        {copy.workspaceFidelity.evidenceBody}
      </Callout>
    </>
  );
}
