"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import {
  ApiPlaygroundPanel,
  Button,
  Callout,
  CodeEditorPane,
  ErrorBanner,
  KpiGrid,
  Modal,
  NotebookCellList,
  PageHeader,
  Panel,
  TerminalConsole,
  VdiSessionPane,
  WorkspaceShell,
  type ApiPlaygroundResponse,
  type WorkspaceMode,
} from "../../../components/ui";
import { ResourceCardGrid } from "../../../components/layouts/ResourceCardGrid";

type Workspace = {
  id?: string;
  status?: string;
  dataset_bundle?: string;
  endpoint_url?: string | null;
  container_id?: string | null;
  idle_timeout_minutes?: number;
  last_active_at?: string;
  application_id?: string | null;
};

// Real per-workspace compute (workstream 4): a real code-server container
// gives a real host:port endpoint_url; the pre-existing placeholder string
// never changes and never has a container_id, so container_id is the
// reliable signal a real session backs this workspace.
function hasRealCompute(w: Workspace): boolean {
  return Boolean(w.container_id && w.endpoint_url);
}

// Next.js App Router requirement: useSearchParams() bails a statically
// prerendered page out of static generation unless wrapped in Suspense --
// this is that boundary, not a functional change to the page's behavior.
export default function WorkspacesPage() {
  return (
    <Suspense fallback={null}>
      <WorkspacesPageInner />
    </Suspense>
  );
}

function WorkspacesPageInner() {
  const { fetchApi } = useApi();
  const router = useRouter();
  const searchParams = useSearchParams();
  // Closes the Lifecycle -> Workspaces silent-ambiguity gap
  // (docs/DESIGN_SYSTEM.md Section 4.1): a real, functional link rather than
  // the two pages being silently unrelated. workspace-service's list()
  // already supports this filter server-side.
  const applicationId = searchParams.get("application_id");
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [pendingDestroy, setPendingDestroy] = useState<string | null>(null);
  const [openWorkspace, setOpenWorkspace] = useState<Workspace | null>(null);
  const [mode, setMode] = useState<WorkspaceMode>("vdi");

  // Playground state -- the priority mode (docs/DESIGN_SYSTEM.md Section
  // 2.2a): tests real, already-shipped sandbox endpoints without depending
  // on the unresolved workspace-compute-provisioning gap.
  const [pgMethod, setPgMethod] = useState("GET");
  const [pgUrl, setPgUrl] = useState("/bank/stats");
  const [pgHeaders, setPgHeaders] = useState("{}");
  const [pgBody, setPgBody] = useState("");
  const [pgSending, setPgSending] = useState(false);
  const [pgResponse, setPgResponse] = useState<ApiPlaygroundResponse | undefined>(undefined);

  // Notebook mode -- real, wired to ml-sandbox-service, the one backend in
  // this stack that actually executes a notebook-shaped pipeline (same
  // service /ml uses live). This is NOT the workspace's own compute (that
  // stays honestly not-yet-provisioned, per workspace-service's placeholder
  // endpoint_url) -- it's a real credit-risk-basic session a user can start
  // from inside any workspace's Notebook tab, not arbitrary code execution.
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
      // invalid JSON in the headers box -- fall through with none rather than block sending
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

  const load = useCallback(async () => {
    const r = await fetchApi(
      applicationId ? `/workspaces?application_id=${applicationId}` : "/workspaces",
    );
    if (!r.ok) {
      setError(r.error || copy.gatewayDown);
      setWorkspaces([]);
      return;
    }
    setError(null);
    const data = r.data as { workspaces?: Workspace[] };
    setWorkspaces(Array.isArray(data.workspaces) ? data.workspaces : []);
  }, [fetchApi, applicationId]);

  useEffect(() => {
    load();
  }, [load]);

  async function provision() {
    const r = await fetchApi("/workspaces", {
      method: "POST",
      body: JSON.stringify({
        dataset_bundle: "customers-10k",
        ...(applicationId ? { application_id: applicationId } : {}),
      }),
    });
    if (!r.ok) {
      setError(r.error || copy.gatewayDown);
      return;
    }
    setNote(`Provisioned ${String((r.data as { id?: string }).id || "")}`);
    load();
  }

  async function transition(id: string, status: string) {
    const r = await fetchApi(`/workspaces/${id}/transition`, {
      method: "POST",
      body: JSON.stringify({ status, reason: "demo UI" }),
    });
    if (!r.ok) {
      setError(r.error || "Transition failed");
      return;
    }
    setNote(`${id} → ${status}`);
    load();
  }

  async function confirmDestroy() {
    if (!pendingDestroy) return;
    const id = pendingDestroy;
    setPendingDestroy(null);
    await transition(id, "DESTROYED");
  }

  return (
    <>
      <PageHeader
        title="Workspaces"
        description={
          applicationId
            ? `Filtered to application ${applicationId}. Provisioning here attaches the new workspace to that application.`
            : "Provision an isolated sandbox environment, mark it ready, suspend it, or destroy it. Destroying a workspace clears its endpoint and cannot be undone."
        }
        actions={
          <>
            {applicationId ? (
              <Button variant="ghost" onClick={() => router.push("/workspaces")}>
                Clear filter
              </Button>
            ) : null}
            <Button variant="ghost" onClick={load}>
              Refresh
            </Button>
          </>
        }
      />
      {error ? <ErrorBanner message={error} /> : null}
      {note ? <p className="muted">{note}</p> : null}

      <KpiGrid
        items={[
          {
            label: "Workspaces",
            value: workspaces.length,
            hint: "Active org rows",
          },
          {
            label: "Ready",
            value: workspaces.filter((w) => w.status === "READY").length,
            hint: "Usable endpoints",
          },
        ]}
      />

      <Panel title="Provision" description="Creates PROVISIONING row">
        <Button onClick={provision}>Provision workspace</Button>
      </Panel>

      <Panel title="Org workspaces">
        {/* Custom layout (docs/ux-audit-method.md Part 12/13, batch 1): a
            fleet of live, individually-actionable environments — a status-
            glowing card grid reads as "operate these" more directly than
            table rows did, matching how real infra/fleet consoles present
            provisioned resources. */}
        <ResourceCardGrid
          items={workspaces}
          keyField={(w) => w.id || ""}
          status={(w) => w.status || "UNKNOWN"}
          title={(w) => w.id || "—"}
          meta={(w) => (
            <>
              <span>{w.dataset_bundle || "—"}</span>
              <span>{w.endpoint_url || "no endpoint yet"}</span>
            </>
          )}
          actions={(w) =>
            w.id ? (
              <>
                <Button variant="ghost" onClick={() => setOpenWorkspace(w)}>
                  Open
                </Button>
                <Button variant="ghost" onClick={() => transition(String(w.id), "READY")}>
                  Ready
                </Button>
                <Button variant="ghost" onClick={() => transition(String(w.id), "SUSPENDED")}>
                  Suspend
                </Button>
                <Button variant="danger" onClick={() => setPendingDestroy(String(w.id))}>
                  Destroy
                </Button>
              </>
            ) : null
          }
          emptyTitle="No workspaces"
          emptyDetail="Provision to call workspace-service."
        />
      </Panel>

      {openWorkspace ? (
        <Panel
          title={`Workspace: ${openWorkspace.id}`}
          description={
            hasRealCompute(openWorkspace)
              ? "VDI is a real per-workspace code-server session, provisioned and torn down by workspace-service against live Docker compute. IDE, Notebook, and Console modes are still shell-only. Playground works today against real sandbox endpoints."
              : "VDI, IDE, Notebook, and Console modes are shell-only until real per-workspace compute is provisioned (workspace-service's endpoint_url is still a placeholder). Playground works today against real sandbox endpoints."
          }
          actions={
            <Button variant="ghost" onClick={() => setOpenWorkspace(null)}>
              Close
            </Button>
          }
        >
          <WorkspaceShell
            workspaceId={String(openWorkspace.id)}
            status={openWorkspace.status || "UNKNOWN"}
            mode={mode}
            onModeChange={setMode}
            idleTimeoutMinutes={openWorkspace.idle_timeout_minutes}
            lastActiveAt={openWorkspace.last_active_at}
          >
            {mode === "vdi" ? (
              <VdiSessionPane
                sessionName={String(openWorkspace.id)}
                connectionState={
                  openWorkspace.status === "READY" && hasRealCompute(openWorkspace)
                    ? "connected"
                    : openWorkspace.status === "READY"
                      ? "provisioning"
                      : "disconnected"
                }
                endpointUrl={openWorkspace.endpoint_url}
              />
            ) : null}
            {mode === "ide" ? <CodeEditorPane ready={false} /> : null}
            {mode === "ide" ? (
              <div className="code-editor-preview-disclosure">
                <Callout title="Preview: the IDE shell's structural design" tone="info">
                  Real per-workspace compute isn&apos;t provisioned yet, so the pane above is the honest
                  current state. This is a structural preview of the same <code>CodeEditorPane</code>{" "}
                  once real compute exists. The file names and code sample are illustrative, and
                  &quot;Run (preview)&quot; is inert; nothing below executes.
                </Callout>
                <CodeEditorPane ready />
              </div>
            ) : null}
            {mode === "notebook" ? <NotebookCellList cells={[]} ready={false} /> : null}
            {mode === "notebook" ? (
              <div className="code-editor-preview-disclosure">
                <Callout title="Real: ml-sandbox-service, not this workspace's own compute" tone="info">
                  This workspace has no per-workspace compute yet (honest empty state above). What
                  follows is a real, separately provisioned backend: the same{" "}
                  <code>ml-sandbox-service</code> the <code>/ml</code> page uses live. Creating a
                  session and running the notebook below make real API calls and return real
                  results; it is one fixed <code>credit-risk-basic</code> pipeline, not arbitrary
                  code execution.
                </Callout>
                <div className="env-viewport">
                  <div className="env-viewport-titlebar">
                    <span className="env-viewport-dot" />
                    ml-sandbox-service · credit-risk-basic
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
                            <strong>credit-risk-basic</strong> is a structured notebook stand-in over
                            a fixed labeled calibration set, run in Postgres.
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
            {mode === "console" ? <TerminalConsole history={[]} connected={false} /> : null}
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
              />
            ) : null}
          </WorkspaceShell>
        </Panel>
      ) : null}

      <Modal
        open={pendingDestroy !== null}
        title="Destroy workspace"
        onClose={() => setPendingDestroy(null)}
      >
        <p>
          This permanently clears the workspace endpoint and cannot be
          undone. Destroy <strong>{pendingDestroy}</strong>?
        </p>
        <div className="page-header-actions">
          <Button variant="ghost" onClick={() => setPendingDestroy(null)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={confirmDestroy}>
            Destroy workspace
          </Button>
        </div>
      </Modal>
    </>
  );
}
