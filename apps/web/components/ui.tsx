import { useEffect, useRef, useState, type ReactNode } from "react";

export function PageHeader({
  title,
  description,
  actions,
  tabs,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  tabs?: ReactNode;
}) {
  return (
    <header className="page-header">
      <div className="page-header-top">
        <div>
          <h1>{title}</h1>
          {description ? <p>{description}</p> : null}
        </div>
        {actions ? <div className="page-header-actions">{actions}</div> : null}
      </div>
      {tabs ? <div className="page-header-tabs">{tabs}</div> : null}
    </header>
  );
}

export function Tabs({
  items,
  value,
  onChange,
}: {
  // `notAvailable` renders a small dot next to the label so a user isn't
  // surprised only after clicking in (docs/DESIGN_SYSTEM.md Section 6
  // reconciliation) -- used by WorkspaceShell's VDI/IDE/Notebook/Console
  // tabs, never by Playground since it's real.
  items: Array<{ id: string; label: string; notAvailable?: boolean }>;
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="tabs" role="tablist">
      {items.map((item) => {
        const selected = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={selected}
            className={selected ? "tab active" : "tab"}
            onClick={() => onChange(item.id)}
            title={item.notAvailable ? `${item.label} mode is not yet available` : undefined}
          >
            {item.label}
            {item.notAvailable ? <span className="tab-not-available-dot" aria-hidden="true" /> : null}
          </button>
        );
      })}
    </div>
  );
}

export function Panel({
  title,
  description,
  actions,
  children,
}: {
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="panel">
      {title || actions ? (
        <div className="panel-header">
          <div>
            {title ? <h2>{title}</h2> : null}
            {description ? <p className="panel-desc">{description}</p> : null}
          </div>
          {actions ? <div className="panel-actions">{actions}</div> : null}
        </div>
      ) : null}
      <div className="panel-body">{children}</div>
    </section>
  );
}

export type StatusTone = "ok" | "warn" | "bad" | "neutral";

// Shared with ResourceCardGrid's status-accent border, so a card's tone and
// its own StatusBadge never drift apart by using two separate regexes.
export function statusTone(status: string): StatusTone {
  if (
    /ACTIVE|AUTHORIZED|READY|APPROVED|ISSUED|POSTED|OPEN|SUCCESS|PASSED|OK|GENERATED/i.test(
      status,
    )
  ) {
    return "ok";
  }
  if (/PENDING|DRAFT|PROVISIONING|AWAITING|UNDER_REVIEW|TESTING/i.test(status)) {
    return "warn";
  }
  if (/REVOKED|REJECTED|CLOSED|FAILED|ERROR|SUSPEND|STALE/i.test(status)) {
    return "bad";
  }
  return "neutral";
}

export function StatusBadge({ status }: { status: string }) {
  return <span className={`badge badge-${statusTone(status)}`}>{status}</span>;
}

export function Callout({
  title,
  children,
  tone = "info",
}: {
  title: string;
  children?: ReactNode;
  tone?: "info" | "warn" | "ok";
}) {
  return (
    <aside className={`callout callout-${tone}`} role="note">
      <strong className="callout-title">{title}</strong>
      {children ? <p>{children}</p> : null}
    </aside>
  );
}

export function StepPanel({
  title,
  index,
  current,
  onEdit,
  children,
}: {
  title: string;
  index: number;
  current: number;
  onEdit?: () => void;
  children: ReactNode;
}) {
  if (index > current) return null;
  if (index < current) {
    return (
      <div className="step-panel-done">
        <span className="badge badge-ok">Done</span>
        <span className="step-panel-done-title">{title}</span>
        {onEdit ? (
          <button type="button" className="step-panel-done-edit" onClick={onEdit}>
            Change
          </button>
        ) : null}
      </div>
    );
  }
  return <Panel title={title}>{children}</Panel>;
}

export function Steps({
  items,
  current,
}: {
  items: string[];
  current: number;
}) {
  return (
    <ol className="steps">
      {items.map((label, i) => {
        const cls =
          i < current ? "step step-done" : i === current ? "step step-current" : "step";
        return (
          <li key={label} className={cls}>
            <span className="step-index">{i + 1}</span>
            {label}
          </li>
        );
      })}
    </ol>
  );
}

export function Field({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
    </div>
  );
}

export function FormRow({
  columns = 1,
  children,
}: {
  columns?: 1 | 2;
  children: ReactNode;
}) {
  return (
    <div className={`form-row${columns === 2 ? " cols-2" : ""}`}>{children}</div>
  );
}

export function CodeBlock({ value }: { value: unknown }) {
  const text =
    typeof value === "string" ? value : JSON.stringify(value, null, 2);
  return <pre className="code-block">{text}</pre>;
}

export function Skeleton({ width = "100%" }: { width?: string }) {
  return <span className="skeleton" style={{ width }} />;
}

export function Modal({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="modal-root" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <button type="button" className="modal-backdrop" aria-label="Close" onClick={onClose} />
      <div className="modal-panel">
        <div className="panel-header">
          <h2 id="modal-title">{title}</h2>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
        </div>
        <div className="panel-body">{children}</div>
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  detail,
}: {
  title: string;
  detail?: string;
}) {
  return (
    <div className="empty-state">
      <strong>{title}</strong>
      {detail ? <p>{detail}</p> : null}
    </div>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="error-banner" role="alert">
      {message}
    </div>
  );
}

export function Button({
  children,
  onClick,
  type = "button",
  variant = "primary",
  disabled,
}: {
  children: ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
  variant?: "primary" | "ghost" | "danger";
  disabled?: boolean;
}) {
  return (
    <button
      type={type}
      className={`btn btn-${variant}`}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}

export type DataTableColumn = string | { label: string; hint?: string };

export function DataTable({
  columns,
  rows,
}: {
  columns: DataTableColumn[];
  rows: Array<Array<ReactNode>>;
}) {
  if (rows.length === 0) {
    return <EmptyState title="No rows" />;
  }
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map((c) => {
              const label = typeof c === "string" ? c : c.label;
              const hint = typeof c === "string" ? undefined : c.hint;
              return (
                <th key={label} title={hint}>
                  {label}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td key={j}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export type KpiItem = {
  label: string;
  value: string | number;
  hint?: string;
  trend?: {
    direction: "up" | "down" | "flat";
    label: string;
  };
};

// --- Workspace compute shell (docs/DESIGN_SYSTEM.md Section 2.2a) ---
// Four tab-switched modes inside one workspace: IDE, Notebook, Console,
// Playground. Playground is the priority build -- it tests real, already-
// shipped sandbox endpoints (AIS/PIS/CoF/CoP/NAMQR) without depending on the
// unresolved workspace-service compute-provisioning gap (endpoint_url is
// still a placeholder string -- see docs/PRD.md). IDE/Notebook/Console render
// an honest "not yet available" state until real per-workspace compute
// exists; they are not faked as working.

export type WorkspaceMode = "vdi" | "ide" | "notebook" | "console" | "playground";

// Idle-timeout display, not a real expiry -- workspaces has no `expires_at`
// column (packages/db/src/migrations/0061_identity_workspace_lifecycle_hardening.sql
// only added `idle_timeout_minutes` + `last_active_at`; a workspace is
// auto-ABANDONED once now() - last_active_at exceeds the timeout, see
// workspace-service's sweep). Rendered as "idle in Xm" / "idle Xm ago" rather
// than a fabricated expiry date.
function idleTimeoutLabel(lastActiveAt: string, idleTimeoutMinutes: number): string {
  const last = new Date(lastActiveAt).getTime();
  if (Number.isNaN(last)) return "";
  const deadline = last + idleTimeoutMinutes * 60_000;
  const minutesLeft = Math.round((deadline - Date.now()) / 60_000);
  if (minutesLeft > 0) return `idle timeout in ${minutesLeft}m`;
  return `idle timeout ${Math.abs(minutesLeft)}m ago`;
}

export function WorkspaceShell({
  workspaceId,
  status,
  mode,
  onModeChange,
  children,
  idleTimeoutMinutes,
  lastActiveAt,
}: {
  workspaceId: string;
  status: string;
  mode: WorkspaceMode;
  onModeChange: (mode: WorkspaceMode) => void;
  children: ReactNode;
  idleTimeoutMinutes?: number;
  lastActiveAt?: string;
}) {
  // Tab order is a deliberate decision (docs/DESIGN_SYSTEM.md Section 2.2a):
  // VDI first/default -- docs/PRD.md frames the whole platform as "NayaOne-
  // style VDI + regulator Observation Deck + bank open banking sandbox," so
  // the full provisioned test environment is the primary sandbox metaphor,
  // not an afterthought alongside the four more granular, task-specific modes.
  // `notAvailable` on the first four: no real per-workspace compute exists
  // yet (workspace-service has no provisioning logic behind endpoint_url --
  // see Section 6's reconciliation), so `available` is currently always
  // false by construction for these four, never by a placeholder-string
  // check. Playground never gets the dot -- it's real today.
  const tabs: Array<{ id: WorkspaceMode; label: string; notAvailable?: boolean }> = [
    { id: "vdi", label: "VDI", notAvailable: true },
    { id: "ide", label: "IDE", notAvailable: true },
    { id: "notebook", label: "Notebook", notAvailable: true },
    { id: "console", label: "Console", notAvailable: true },
    { id: "playground", label: "Playground" },
  ];
  return (
    <div className="workspace-shell">
      <div className="workspace-shell-header">
        <div>
          <span className="workspace-shell-id">{workspaceId}</span>
          <StatusBadge status={status} />
          {idleTimeoutMinutes != null && lastActiveAt ? (
            <span className="workspace-shell-idle">{idleTimeoutLabel(lastActiveAt, idleTimeoutMinutes)}</span>
          ) : null}
        </div>
        <Tabs items={tabs} value={mode} onChange={(id) => onModeChange(id as WorkspaceMode)} />
      </div>
      <div className="workspace-shell-body">{children}</div>
    </div>
  );
}

function ComputeNotProvisioned({ mode }: { mode: string }) {
  return (
    <EmptyState
      title={`${mode} mode is not available yet`}
      detail="Real per-workspace compute isn't provisioned in this sandbox yet (workspace-service's endpoint_url is a placeholder today). This mode's shell is built and ready to wire up once that backend exists. It never simulates a live environment."
    />
  );
}

// VDI: a streamed remote-desktop view of the sandbox's provisioned test
// environment, inside a bordered "device frame" -- categorically different
// from the other four modes (a streamed pixel surface, not a content pane).
// UI-shell-only pending the backend VDI/compute dependency (docs/PRD.md) --
// this component never fakes a live stream; it always shows a real
// connection state.
export type VdiConnectionState = "provisioning" | "connected" | "disconnected" | "ended";

export function VdiSessionPane({
  sessionName,
  connectionState,
  endpointUrl,
  onDisconnect,
  onFullscreen,
  onRestart,
}: {
  sessionName: string;
  connectionState: VdiConnectionState;
  // Real per-workspace compute (workstream 4): once workspace-service
  // provisions a real code-server container, endpoint_url is a real
  // host:port, not the placeholder string — render it live instead of the
  // not-yet-provisioned empty state.
  endpointUrl?: string | null;
  onDisconnect?: () => void;
  onFullscreen?: () => void;
  onRestart?: () => void;
}) {
  const statusLabel =
    connectionState === "connected"
      ? "CONNECTED"
      : connectionState === "provisioning"
        ? "PROVISIONING"
        : connectionState === "ended"
          ? "ENDED"
          : "DISCONNECTED";
  return (
    <div className="vdi-session-pane">
      <div className="vdi-session-titlebar">
        <span className="vdi-session-name">{sessionName}</span>
        <StatusBadge status={statusLabel} />
        <div className="vdi-session-controls">
          <Button variant="ghost" onClick={onFullscreen} disabled={connectionState !== "connected"}>
            Fullscreen
          </Button>
          <Button variant="ghost" onClick={onRestart}>
            Restart session
          </Button>
          <Button variant="ghost" onClick={onDisconnect} disabled={connectionState !== "connected"}>
            Disconnect
          </Button>
        </div>
      </div>
      <div className="vdi-session-stream">
        {connectionState === "connected" && endpointUrl ? (
          <iframe
            src={endpointUrl}
            title={`${sessionName} code-server session`}
            className="vdi-session-iframe"
            style={{ width: "100%", height: "100%", border: 0 }}
          />
        ) : connectionState === "connected" ? null : (
          <EmptyState
            title={
              connectionState === "provisioning"
                ? "Provisioning session…"
                : connectionState === "ended"
                  ? "Session ended"
                  : "Not connected"
            }
            detail="Real per-workspace VDI compute isn't provisioned in this sandbox yet (workspace-service's endpoint_url is a placeholder today). This pane is built and ready to stream a real session once that backend exists."
          />
        )}
      </div>
    </div>
  );
}

// IDE file tree + code sample below are illustrative only -- they represent
// what a fintech's real integration code against this sandbox might look
// like, not files that exist on any real filesystem (no per-workspace
// compute is provisioned yet -- docs/PRD.md). The layout itself is grounded
// in the converging pattern across mainstream Python IDEs/editors (PyCharm,
// VS Code, Spyder, Atom, Sublime -- see the survey at
// https://www.netguru.com/blog/top-python-ides): a narrow fixed-width file
// tree on the left, a horizontal open-file tab strip above the editor, a
// persistent run control, a left-edge gutter for line numbers and inline
// error markers, and an output panel docked along the full width of the
// bottom rather than the side. Reproducing that shape (not any single IDE's
// full feature set) is what makes this read as a real code editor rather
// than a generic three-pane layout.
const CODE_EDITOR_FILES = ["client.py", "test_ais.py", "README.md"];

// One realistic, illustrative snippet calling this platform's own AIS
// endpoint (apps/ais-service's real `GET /accounts` route, reached through
// the gateway at /ais/accounts -- docs/DESIGN_SYSTEM.md Section 3.5). Each
// line is tokenized by hand against the four fixed syntax-role tokens
// (Section 1.7) -- no syntax-highlighting library is introduced for one
// static illustrative sample.
const CODE_EDITOR_SAMPLE: Array<{ error?: boolean; tokens: Array<{ text: string; tok?: "keyword" | "string" | "comment" | "function" }> }> = [
  { tokens: [{ text: "# client.py (illustrative sandbox integration, not a real file)", tok: "comment" }] },
  { tokens: [{ text: "import", tok: "keyword" }, { text: " requests" }] },
  { tokens: [{ text: "" }] },
  { tokens: [{ text: "BASE_URL = ", tok: undefined }, { text: '"https://api.sandbox.buffr.ai/ais"', tok: "string" }] },
  { tokens: [{ text: "" }] },
  { tokens: [{ text: "def", tok: "keyword" }, { text: " " }, { text: "get_accounts", tok: "function" }, { text: "(token: str) -> dict:" }] },
  {
    tokens: [{ text: "    response = requests." }, { text: "get", tok: "function" }, { text: "(" }],
  },
  { tokens: [{ text: '        f"{BASE_URL}/accounts",', tok: "string" }] },
  {
    error: true,
    tokens: [{ text: '        headers={"Authorization": ' }, { text: 'f"Bearer {token}"', tok: "string" }, { text: "}," }],
  },
  { tokens: [{ text: "    )" }] },
  { tokens: [{ text: "    " }, { text: "return", tok: "keyword" }, { text: " response.json()" }] },
];

export function CodeEditorPane({ ready = false }: { ready?: boolean }) {
  if (!ready) return <ComputeNotProvisioned mode="IDE" />;
  return (
    <div className="code-editor-pane">
      <div className="code-editor-filetree" aria-label="Files">
        <div className="code-editor-filetree-header">FILES</div>
        <ul className="code-editor-filetree-list">
          {CODE_EDITOR_FILES.map((file, i) => (
            <li key={file} className={i === 0 ? "code-editor-file active" : "code-editor-file"}>
              {file}
            </li>
          ))}
        </ul>
        <p className="code-editor-filetree-note">
          Illustrative structure. No files exist on a real filesystem yet.
        </p>
      </div>
      <div className="code-editor-main">
        <div className="code-editor-tabs" role="tablist" aria-label="Open files">
          <span className="code-editor-tab active" role="tab" aria-selected="true">
            <span className="code-editor-tab-dot" aria-hidden="true" />
            {CODE_EDITOR_FILES[0]}
          </span>
          <Button variant="ghost" disabled>
            Run (preview)
          </Button>
        </div>
        <div className="code-editor-editor">
          <div className="code-editor-gutter" aria-hidden="true">
            {CODE_EDITOR_SAMPLE.map((line, i) => (
              <span
                key={i}
                className={line.error ? "code-editor-gutter-line error" : "code-editor-gutter-line"}
                title={line.error ? "Illustrative error marker, not a live lint result" : undefined}
              >
                {i + 1}
              </span>
            ))}
          </div>
          <pre className="code-editor-code">
            {CODE_EDITOR_SAMPLE.map((line, i) => (
              <span key={i} style={{ display: "block" }}>
                {line.tokens.map((t, j) =>
                  t.tok ? (
                    <span key={j} className={`tok-${t.tok}`}>
                      {t.text}
                    </span>
                  ) : (
                    <span key={j}>{t.text}</span>
                  ),
                )}
              </span>
            ))}
          </pre>
        </div>
        <div className="code-editor-output" aria-label="Run output">
          <div className="code-editor-output-header">
            <span>OUTPUT</span>
            <span>Preview only, not executed</span>
          </div>
          <pre className="code-editor-output-body">
            $ python client.py{"\n"}
            {'{"institution": "FIRST_BANK", "accounts": [...]}'}
          </pre>
        </div>
      </div>
    </div>
  );
}

export type NotebookCell = {
  id: string;
  kind: "markdown" | "code";
  content: ReactNode;
  output?: ReactNode;
  running?: boolean;
  runLabel?: string;
  onRun?: () => void;
  // Jupyter-style execution count (docs/DESIGN_SYSTEM.md Section 2.2a,
  // researched against real Jupyter Notebook UI conventions per
  // https://jupyter-notebook.readthedocs.io/en/stable/ui_components.html):
  // undefined = never run ("[ ]:"), a number = the nth successful execution
  // this session ("[3]:"). The caller owns the counter -- this component
  // only renders it, so a real re-run increments a real count rather than a
  // decorative one.
  executionCount?: number;
  // A visibly-present, disabled Run button (same convention as VdiSessionPane's
  // disabled Restart/Disconnect controls) -- for illustrative preview cells
  // where onRun is a no-op, so the button reads as "not connected," not
  // "doesn't exist."
  runDisabled?: boolean;
};

// `ready=false` (default) renders the honest not-yet-provisioned state for
// the generic workspace-shell VDI/IDE/Notebook/Console modes (Section 2.2a),
// where no real backend exists yet. A caller with a real, already-shipped
// backend (e.g. /ml against ml-sandbox-service) passes ready + per-cell
// onRun handlers to get a genuine, live notebook -- not a decorative shell.
// `kernelLabel`/`kernelStatus` render a minimal top toolbar bar (session
// identity + status) -- the real-Jupyter-UI reference's menu bar and file
// browser are deliberately not reproduced: this is a fixed single-notebook
// sandbox stand-in, not a general-purpose notebook server, and a full
// File/Edit/View/Run/Kernel menu bar would imply capability (new files,
// kernel switching, git) this service does not have.
export function NotebookCellList({
  cells,
  ready = false,
  kernelLabel,
  kernelStatus,
  showAddCell = false,
}: {
  cells: NotebookCell[];
  ready?: boolean;
  kernelLabel?: string;
  kernelStatus?: string;
  // Renders a Jupyter-style "+ Code" / "+ Markdown" add-cell row, always
  // disabled -- no backend anywhere in this stack (including the live /ml
  // usage) supports adding cells to a notebook; this is a structural-preview
  // affordance only, visible so the pane doesn't read as missing a feature,
  // never a working one (docs/DESIGN_SYSTEM.md Section 1.7/2.2a honesty rule).
  showAddCell?: boolean;
}) {
  if (!ready) return <ComputeNotProvisioned mode="Notebook" />;
  return (
    <div className="notebook-cell-list">
      {kernelLabel ? (
        <div className="notebook-toolbar">
          <span className="notebook-toolbar-kernel">{kernelLabel}</span>
          {kernelStatus ? <StatusBadge status={kernelStatus} /> : null}
        </div>
      ) : null}
      {cells.map((cell) => (
        <div key={cell.id} className={`notebook-cell notebook-cell-${cell.kind}`}>
          {cell.kind === "code" ? (
            <span className="notebook-cell-exec-count">
              [{cell.running ? "*" : cell.executionCount ?? " "}]:
            </span>
          ) : null}
          <div className="notebook-cell-body">{cell.content}</div>
          {cell.kind === "code" ? (
            <div className="notebook-cell-footer">
              {cell.onRun ? (
                <Button variant="ghost" onClick={cell.onRun} disabled={cell.running || cell.runDisabled}>
                  {cell.running ? "Running…" : cell.runLabel || "Run"}
                </Button>
              ) : null}
              {cell.output ? <pre className="code-block">{cell.output}</pre> : null}
            </div>
          ) : null}
        </div>
      ))}
      {showAddCell ? (
        <div className="notebook-add-cell-row" title="Adding cells isn't available in this sandbox yet">
          <Button variant="ghost" disabled>
            + Code
          </Button>
          <Button variant="ghost" disabled>
            + Markdown
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export function TerminalConsole({
  history,
  connected = false,
  onSubmit,
}: {
  history: string[];
  connected?: boolean;
  onSubmit?: (line: string) => void;
}) {
  return (
    <div className="terminal-console">
      <div className="terminal-console-status">
        <span className={`badge badge-${connected ? "ok" : "neutral"}`}>
          {connected ? "Sandbox session connected" : "Sandbox session not connected"}
        </span>
      </div>
      <div className="terminal-console-history">
        {history.map((line, i) => (
          <div key={i} className="terminal-console-line">
            {line}
          </div>
        ))}
      </div>
      <form
        className="terminal-console-input"
        onSubmit={(e) => {
          e.preventDefault();
          const input = e.currentTarget.elements.namedItem("line") as HTMLInputElement;
          if (input?.value && onSubmit) onSubmit(input.value);
          if (input) input.value = "";
        }}
      >
        <span className="terminal-console-prompt">$</span>
        <input name="line" type="text" disabled={!connected} autoComplete="off" />
      </form>
    </div>
  );
}

export type ApiPlaygroundResponse = {
  status: number;
  timeMs: number;
  headers: Record<string, string>;
  body: unknown;
};

// Real, already-shipped endpoint groups a fintech tests first, taken
// directly from apps/api-gateway/src/main.ts's real PREFIX_MAP -- never guessed.
const PLAYGROUND_ENDPOINT_GROUPS: Array<{ label: string; prefix: string }> = [
  { label: "AIS: account information", prefix: "/ais" },
  { label: "PIS: payment initiation", prefix: "/pis" },
  { label: "CoF: confirmation of funds", prefix: "/cof" },
  { label: "CoP: confirmation of payee", prefix: "/cop" },
  { label: "NAMQR: Namibia QR", prefix: "/namqr" },
];

// Method → semantic token mapping by meaning, not four arbitrary new hues
// (docs/DESIGN_SYSTEM.md Section 1.7): destructive methods lean
// --buffr-danger-adjacent, safe reads lean --buffr-info-adjacent, POST uses
// the primary accent.
function methodTone(method: string): "danger" | "info" | "accent" {
  if (method === "DELETE" || method === "PUT") return "danger";
  if (method === "GET") return "info";
  return "accent";
}

type PlaygroundHistoryEntry = { method: string; url: string; status: number; timeMs: number };

export function ApiPlaygroundPanel({
  method,
  url,
  onMethodChange,
  onUrlChange,
  headers,
  onHeadersChange,
  body,
  onBodyChange,
  onSend,
  response,
  sending = false,
}: {
  method: string;
  url: string;
  onMethodChange: (v: string) => void;
  onUrlChange: (v: string) => void;
  headers: string;
  onHeadersChange: (v: string) => void;
  body: string;
  onBodyChange: (v: string) => void;
  onSend: () => void;
  response?: ApiPlaygroundResponse;
  sending?: boolean;
}) {
  // In-memory last-5-requests strip -- no backend persistence needed
  // (docs/DESIGN_SYSTEM.md Section 6 reconciliation). Recorded once per
  // completed response, newest first, capped at 5.
  const [history, setHistory] = useState<PlaygroundHistoryEntry[]>([]);
  const lastRecordedResponse = useRef<ApiPlaygroundResponse | undefined>(undefined);
  useEffect(() => {
    if (!response || response === lastRecordedResponse.current) return;
    lastRecordedResponse.current = response;
    setHistory((prev) => [{ method, url, status: response.status, timeMs: response.timeMs }, ...prev].slice(0, 5));
  }, [response, method, url]);

  return (
    <div className="api-playground">
      <div className="api-playground-request">
        {history.length > 0 ? (
          <div className="api-playground-history" aria-label="Recent requests">
            {history.map((entry, i) => (
              <button
                key={i}
                type="button"
                className="api-playground-history-item"
                onClick={() => {
                  onMethodChange(entry.method);
                  onUrlChange(entry.url);
                }}
                title={`${entry.status} · ${entry.timeMs} ms`}
              >
                <span className={`api-method-tag api-method-${methodTone(entry.method)}`}>{entry.method}</span>
                <span className="api-playground-history-url">{entry.url}</span>
              </button>
            ))}
          </div>
        ) : null}
        <div className="api-playground-request-line">
          <select
            value={method}
            onChange={(e) => onMethodChange(e.target.value)}
            className={`api-method-select api-method-${methodTone(method)}`}
          >
            <option>GET</option>
            <option>POST</option>
            <option>PUT</option>
            <option>DELETE</option>
          </select>
          <input
            type="text"
            value={url}
            onChange={(e) => onUrlChange(e.target.value)}
            placeholder="/ais/accounts"
          />
          <Button onClick={onSend} disabled={sending}>
            {sending ? "Sending…" : "Send"}
          </Button>
        </div>
        <Field id="playground-endpoint-group" label="Quick-pick a sandboxed endpoint group">
          <select
            id="playground-endpoint-group"
            value=""
            onChange={(e) => {
              if (e.target.value) onUrlChange(e.target.value);
              e.target.value = "";
            }}
          >
            <option value="">Choose a shipped endpoint group…</option>
            {PLAYGROUND_ENDPOINT_GROUPS.map((g) => (
              <option key={g.prefix} value={g.prefix}>
                {g.label} ({g.prefix})
              </option>
            ))}
          </select>
        </Field>
        <Field id="playground-headers" label="Headers (JSON)">
          <textarea
            id="playground-headers"
            value={headers}
            onChange={(e) => onHeadersChange(e.target.value)}
            rows={4}
          />
        </Field>
        <Field id="playground-body" label="Body (JSON)">
          <textarea
            id="playground-body"
            value={body}
            onChange={(e) => onBodyChange(e.target.value)}
            rows={8}
          />
        </Field>
      </div>
      <div className="api-playground-response">
        {response ? (
          <>
            <div className="api-playground-response-meta">
              <StatusBadge status={response.status < 400 ? "OK" : "FAILED"} />
              <span>{response.status}</span>
              <span>{response.timeMs} ms</span>
            </div>
            <CodeBlock value={response.headers} />
            <CodeBlock value={response.body} />
          </>
        ) : (
          <EmptyState title="No request sent yet" detail="Send a request against a real sandbox endpoint (AIS/PIS/CoF/CoP/NAMQR) to see the response here." />
        )}
      </div>
    </div>
  );
}

// CredentialsPanel — Section 2.3 gap closure. Backend is real
// (identity-service's api_keys table + POST/GET /api-keys, POST
// /api-keys/:id/revoke, all live behind the gateway's /identity prefix —
// confirmed by reading apps/identity-service/src/main.ts directly). Rotation is
// a real backend action: POST /api-keys/:id/rotate issues a replacement with the same
// scope and leaves the old key valid for the grace period set in configuration.
export type ApiKeyRow = {
  id: string;
  label: string;
  key_prefix: string;
  status: string;
  last_used_at?: string | null;
  expires_at?: string | null;
  created_at?: string;
  workspace_id?: string | null;
};

export function CredentialsPanel({
  apiKeys,
  newLabel,
  onNewLabelChange,
  onCreate,
  creating = false,
  onRevoke,
  onRotate,
  revealedToken,
  onDismissReveal,
}: {
  apiKeys: ApiKeyRow[];
  newLabel: string;
  onNewLabelChange: (v: string) => void;
  onCreate: () => void;
  creating?: boolean;
  onRevoke: (id: string) => void;
  onRotate: (id: string) => void;
  revealedToken?: { label: string; token: string };
  onDismissReveal: () => void;
}) {
  return (
    <div className="credentials-panel">
      <Panel
        title="Create API key"
        description="M2M credential for calling sandbox endpoints without a user session. The raw key is shown once, immediately after creation. Store it then, it is never shown again."
      >
        <Field id="credentials-new-label" label="Label">
          <input
            id="credentials-new-label"
            type="text"
            value={newLabel}
            onChange={(e) => onNewLabelChange(e.target.value)}
            placeholder="e.g. CI pipeline"
          />
        </Field>
        <Button onClick={onCreate} disabled={creating || !newLabel.trim()}>
          {creating ? "Creating…" : "Create key"}
        </Button>
      </Panel>

      <Panel title="Active keys">
        {apiKeys.length === 0 ? (
          <EmptyState title="No API keys yet" detail="Create one above to call sandbox endpoints machine-to-machine." />
        ) : (
          <DataTable
            columns={["Label", "Prefix", "Scope", "Status", "Last used", "Expires", ""]}
            rows={apiKeys.map((k) => [
              k.label,
              <code key="prefix">{k.key_prefix}…</code>,
              k.workspace_id ? "One workspace" : "Organisation",
              <StatusBadge key="status" status={k.status} />,
              k.last_used_at || "never",
              k.expires_at || "no expiry",
              k.status === "ACTIVE" ? (
                <span key="actions">
                  <Button onClick={() => onRotate(k.id)}>Rotate</Button>{" "}
                  <Button variant="danger" onClick={() => onRevoke(k.id)}>
                    Revoke
                  </Button>
                </span>
              ) : null,
            ])}
          />
        )}
      </Panel>

      <Modal open={!!revealedToken} title="Store this key now" onClose={onDismissReveal}>
        <p>
          The raw key for <strong>{revealedToken?.label}</strong> is shown once and cannot be
          retrieved again after you close this dialog.
        </p>
        <pre className="credentials-token-reveal">{revealedToken?.token}</pre>
        <Button onClick={onDismissReveal}>I&apos;ve stored it</Button>
      </Modal>
    </div>
  );
}

export function KpiGrid({ items }: { items: KpiItem[] }) {
  return (
    <div className="kpi-grid">
      {items.map((item) => (
        <div key={item.label} className="kpi">
          <span className="kpi-label">{item.label}</span>
          <span className="kpi-value">{item.value}</span>
          {item.trend ? (
            <span className={`kpi-trend kpi-trend-${item.trend.direction}`}>
              {item.trend.direction === "up"
                ? "↑ "
                : item.trend.direction === "down"
                  ? "↓ "
                  : "→ "}
              {item.trend.label}
            </span>
          ) : null}
          {item.hint ? <span className="kpi-hint">{item.hint}</span> : null}
        </div>
      ))}
    </div>
  );
}
