import { statusTone, type StatusTone } from "../lib/status-tone";
import { getAllowedWorkspaceUrl } from "../lib/workspace-origins";
import Link from "next/link";
import { Children, cloneElement, createContext, isValidElement, useContext, useEffect, useRef, useState, type KeyboardEvent, type ReactElement, type ReactNode } from "react";
import { copy } from "../lib/copy";
import { safeReturnPath } from "../lib/safe-return";
import { responseHasFaultSignal } from "../lib/workspace-compute";

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  tabs,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  tabs?: ReactNode;
}) {
  return (
    <header className="page-header">
      <div className="page-header-top">
        <div>
          {eyebrow ? <p className="page-eyebrow">{eyebrow}</p> : null}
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
  // reconciliation) -- used by WorkspaceShell's VDI/Code/Notebook tabs,
  // never by Playground since it's real.
  items: Array<{ id: string; label: string; notAvailable?: boolean }>;
  value: string;
  onChange: (id: string) => void;
}) {
  // Roving tabindex: one tab stop for the list, arrow keys move between tabs (WAI-ARIA tabs pattern).
  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const tabs = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
    const at = tabs.indexOf(document.activeElement as HTMLButtonElement);
    if (at < 0) return;
    const to = e.key === "ArrowRight" ? (at + 1) % tabs.length : e.key === "ArrowLeft" ? (at - 1 + tabs.length) % tabs.length : e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    tabs[to].focus();
    onChange(items[to].id);
  }
  return (
    <div className="tabs" role="tablist" onKeyDown={onKeyDown}>
      {items.map((item) => {
        const selected = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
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

// The panel title names any table inside it (visually hidden caption) unless the table passes its own.
const PanelTitleContext = createContext<string | undefined>(undefined);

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
      <PanelTitleContext.Provider value={title}>
        <div className="panel-body">{children}</div>
      </PanelTitleContext.Provider>
    </section>
  );
}

export type { StatusTone };
export { statusTone };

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
      {children ? <div className="callout-body">{children}</div> : null}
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
        <span className="badge badge-ok">{copy.primitives.stepDone}</span>
        <span className="step-panel-done-title">{title}</span>
        {onEdit ? (
          <button type="button" className="step-panel-done-edit" onClick={onEdit}>
            {copy.primitives.stepChange}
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

/**
 * Labelled control. `hint` and `error` render below the control (ids `${id}-hint`, `${id}-error`);
 * a single element child receives `aria-describedby`, `aria-invalid` and `required` automatically.
 * `required` also adds a text marker, never colour alone.
 */
function describe(child: ReactNode, id: string, hint?: string, error?: string, required?: boolean): ReactNode {
  const ids = [hint ? `${id}-hint` : "", error ? `${id}-error` : ""].filter(Boolean).join(" ");
  if (Children.count(child) !== 1 || !isValidElement(child) || (!ids && !error && !required)) return child;
  return cloneElement(child as ReactElement<Record<string, unknown>>, {
    "aria-describedby": ids || undefined,
    "aria-invalid": error ? true : undefined,
    required: required || undefined,
  });
}

export function Field({
  id,
  label,
  hint,
  error,
  required,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={error ? "field field-invalid" : "field"}>
      <label htmlFor={id}>
        {label}
        {required ? <span className="field-required"> ({copy.primitives.required})</span> : null}
      </label>
      {describe(children, id, hint, error, required)}
      {hint ? (
        <p id={`${id}-hint`} className="field-hint">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="field-error">
          {error}
        </p>
      ) : null}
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
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  // Focus moves into the dialog on open, Escape closes it, Tab stays inside it, and focus returns to the trigger on close.
  useEffect(() => {
    if (!open) return;
    const trigger = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    const focusable = () =>
      Array.from(panel?.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])') ?? []);
    (focusable().find((el) => el.tagName === "INPUT" || el.tagName === "SELECT" || el.tagName === "TEXTAREA") ?? focusable()[0] ?? panel)?.focus();
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeRef.current();
        return;
      }
      if (e.key !== "Tab") return;
      const items = focusable();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      trigger?.focus?.();
    };
  }, [open]);
  if (!open) return null;
  return (
    <div className="modal-root" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <button type="button" className="modal-backdrop" aria-label={copy.primitives.close} onClick={onClose} tabIndex={-1} />
      <div className="modal-panel" ref={panelRef} tabIndex={-1}>
        <div className="panel-header">
          <h2 id="modal-title">{title}</h2>
          <Button variant="ghost" onClick={onClose}>
            {copy.primitives.close}
          </Button>
        </div>
        <div className="panel-body">{children}</div>
      </div>
    </div>
  );
}

export function ReasonModal({
  open,
  title,
  confirmLabel,
  onClose,
  onConfirm,
  children,
}: {
  open: boolean;
  title: string;
  children?: ReactNode;
  confirmLabel: string;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}) {
  const [reason, setReason] = useState("");
  const [touched, setTouched] = useState(false);
  const valid = reason.trim().length > 0;
  function close() {
    setReason("");
    setTouched(false);
    onClose();
  }
  function confirm() {
    setTouched(true);
    if (!valid) return;
    const text = reason.trim();
    setReason("");
    setTouched(false);
    onConfirm(text);
  }
  const r = copy.primitives.reason;
  return (
    <Modal open={open} title={title} onClose={close}>
      {children}
      <Field id="reason-modal-text" label={r.label} hint={r.hint} required error={touched && !valid ? r.required : undefined}>
        <textarea id="reason-modal-text" value={reason} onChange={(e) => setReason(e.target.value)} />
      </Field>
      <div className="page-header-actions">
        <Button variant="ghost" onClick={close}>
          {r.cancel}
        </Button>
        <Button onClick={confirm} disabled={!valid}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}

export type PendingChange = { id: string; status: string };

/** Collects the reason for a status change on one record, then hands id, status and reason back. */
export function StatusChangeModal({
  pending,
  setPending,
  onConfirm,
}: {
  pending: PendingChange | null;
  setPending: (next: PendingChange | null) => void;
  onConfirm: (id: string, status: string, reason: string) => void;
}) {
  return (
    <ReasonModal
      open={pending !== null}
      title={copy.primitives.reason.statusTitle}
      confirmLabel={copy.primitives.reason.statusConfirm}
      onClose={() => setPending(null)}
      onConfirm={(reason) => {
        setPending(null);
        if (pending) onConfirm(pending.id, pending.status, reason);
      }}
    />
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
      <p>{detail ?? copy.emptyGenericNext}</p>
    </div>
  );
}

/** Labelled return to a stable parent. Never uses window.history.back(); validates the path. */
export function ReturnLink({
  href,
  label,
  fallback = "/",
}: {
  href: string;
  label: string;
  fallback?: string;
}) {
  const path = safeReturnPath(href, fallback);
  return (
    <p className="return-link">
      <Link href={path}>{label}</Link>
    </p>
  );
}

export function LoadingState({ label }: { label: string }) {
  return (
    <div className="loading-state" role="status" aria-live="polite">
      <span>
        <span className="loading-dot" aria-hidden="true" />
        {label}
      </span>
    </div>
  );
}

/** One polite live region for status messages (saved, switched, ready). Always mounted, so changes are announced. */
export function LiveStatus({ message }: { message: string }) {
  return (
    <p className="sr-only" role="status" aria-live="polite">
      {message}
    </p>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="error-banner" role="alert">
      {message}
    </div>
  );
}


/** Keeps accepted / cleared / settled visually distinct when the caller supplies them. */
export function PaymentState({
  label,
  explanation,
}: {
  label: string;
  explanation?: string;
}) {
  return (
    <div className="payment-state">
      <StatusBadge status={label} />
      {explanation ? <p>{explanation}</p> : null}
      <p className="muted">
        Sandbox simulation. An accepted payment is not necessarily settled.
      </p>
    </div>
  );
}

export function Button({
  children,
  onClick,
  type = "button",
  variant = "primary",
  disabled,
  block = false,
}: {
  children: ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
  variant?: "primary" | "ghost" | "danger";
  disabled?: boolean;
  /** Full width of its container, for the single action of a form card. */
  block?: boolean;
}) {
  return (
    <button
      type={type}
      className={`btn btn-${variant}${block ? " btn-block" : ""}`}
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
  caption,
  emptyTitle,
  emptyDetail,
}: {
  columns: DataTableColumn[];
  rows: Array<Array<ReactNode>>;
  caption?: string;
  emptyTitle?: string;
  emptyDetail?: string;
}) {
  const panelTitle = useContext(PanelTitleContext);
  if (rows.length === 0) {
    return (
      <EmptyState
        title={emptyTitle ?? copy.primitives.tableEmpty}
        detail={emptyDetail ?? copy.primitives.tableEmptyDetail}
      />
    );
  }
  const name =
    caption ?? panelTitle ?? columns.map((c) => (typeof c === "string" ? c : c.label)).join(", ");
  return (
    <div className="table-wrap">
      <table className="data-table">
        <caption className="sr-only">{name}</caption>
        <thead>
          <tr>
            {columns.map((c) => {
              const label = typeof c === "string" ? c : c.label;
              const hint = typeof c === "string" ? undefined : c.hint;
              return (
                <th key={label} scope="col" title={hint}>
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
// The shell and mode rail live in components/workspace-shell.tsx. This file keeps the
// shared panes: honest not-provisioned state, VDI, notebook cells, API playground.

export function ComputeNotProvisioned({ mode }: { mode: string }) {
  return (
    <EmptyState
      title={copy.primitives.workspace.modeUnavailableTitle.replace("{mode}", mode)}
      detail={copy.primitives.workspace.modeUnavailableDetail}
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
        {(() => {
          const safeUrl =
            connectionState === "connected" ? getAllowedWorkspaceUrl(endpointUrl) : null;
          if (safeUrl) {
            return (
              <iframe
                src={safeUrl}
                title={`${sessionName} code-server session`}
                className="vdi-session-iframe"
                style={{ width: "100%", height: "100%", border: 0 }}
              />
            );
          }
          if (connectionState === "connected") return null;
          return (
            <EmptyState
              title={
                connectionState === "provisioning"
                  ? "Provisioning session…"
                  : connectionState === "ended"
                    ? "Session ended"
                    : "Not connected"
              }
              detail={
                connectionState === "provisioning"
                  ? "workspace-service is starting a code-server container, or fell back after a Docker failure (endpoint_url then points at workspace-service itself with no container_id)."
                  : "No live VDI stream for this workspace. Provision succeeds only when WORKSPACE_COMPUTE_ENABLED is on and Docker can start codercom/code-server; otherwise the pane stays disconnected."
              }
            />
          );
        })()}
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
  onLoadFaultPreset,
  faultPresetBusy = false,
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
  /** Fills method/URL for the first bank account that carries error_behavior. */
  onLoadFaultPreset?: () => void;
  faultPresetBusy?: boolean;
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

  const faultSignal = response ? responseHasFaultSignal(response.body) : false;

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
          {onLoadFaultPreset ? (
            <Button variant="ghost" onClick={onLoadFaultPreset} disabled={faultPresetBusy}>
              {faultPresetBusy ? copy.primitives.workspace.faultPresetLoading : copy.primitives.workspace.faultPresetLabel}
            </Button>
          ) : null}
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
            {faultSignal ? (
              <Callout title={copy.primitives.workspace.faultSignalTitle} tone="warn">
                {copy.primitives.workspace.faultSignalDetail}
              </Callout>
            ) : null}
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
  effective_status?: string;
  last_used_at?: string | null;
  expires_at?: string | null;
  created_at?: string;
  workspace_id?: string | null;
};

export function CredentialsPanel({
  apiKeys,
  keysState = "ready",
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
  keysState?: "loading" | "ready" | "failed";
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
        <Field id="credentials-new-label" label="Label" hint={copy.consoleStates.credentials.labelHint}>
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
        {keysState === "loading" ? (
          <Skeleton />
        ) : keysState === "failed" ? (
          <ErrorBanner message={copy.consoleStates.credentials.failed} />
        ) : apiKeys.length === 0 ? (
          <EmptyState title="No API keys yet" detail="Create one above to call sandbox endpoints machine-to-machine." />
        ) : (
          <DataTable
            columns={["Label", "Prefix", "Scope", "Status", "Last used", "Expires", "Actions"]}
            rows={apiKeys.map((k) => [
              k.label,
              <code key="prefix">{k.key_prefix}…</code>,
              k.workspace_id ? "One workspace" : "Organisation",
              <StatusBadge key="status" status={k.effective_status ?? k.status} />,
              k.last_used_at || copy.consoleStates.never,
              k.expires_at || copy.consoleStates.noExpiry,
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

      <Modal open={!!revealedToken} title={copy.primitives.keyStoredTitle} onClose={onDismissReveal}>
        <p>
          The raw key for <strong>{revealedToken?.label}</strong> is shown once and cannot be
          retrieved again after you close this dialog.
        </p>
        <pre className="credentials-token-reveal">{revealedToken?.token}</pre>
        <Button onClick={onDismissReveal}>{copy.primitives.keyStoredConfirm}</Button>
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
