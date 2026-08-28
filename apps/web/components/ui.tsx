import type { ReactNode } from "react";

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
  items: Array<{ id: string; label: string }>;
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
          >
            {item.label}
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

export function StatusBadge({ status }: { status: string }) {
  const tone =
    /ACTIVE|AUTHORIZED|READY|APPROVED|ISSUED|POSTED|OPEN|SUCCESS|PASSED|OK|GENERATED/i.test(
      status,
    )
      ? "ok"
      : /PENDING|DRAFT|PROVISIONING|AWAITING|UNDER_REVIEW|TESTING/i.test(
          status,
        )
        ? "warn"
        : /REVOKED|REJECTED|CLOSED|FAILED|ERROR|SUSPEND|STALE/i.test(status)
          ? "bad"
          : "neutral";
  return <span className={`badge badge-${tone}`}>{status}</span>;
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
  variant?: "primary" | "ghost";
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

export function DataTable({
  columns,
  rows,
}: {
  columns: string[];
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
            {columns.map((c) => (
              <th key={c}>{c}</th>
            ))}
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
