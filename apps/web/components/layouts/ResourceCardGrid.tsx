import type { ReactNode } from "react";
import { EmptyState, StatusBadge, statusTone } from "../ui";

// Custom-layout batch 1 (docs/ux-audit-method.md Part 12/13): a fleet of
// live, individually-actionable resources (workspaces today; the catalog
// pages next) reads better as a status-glowing card grid than as table
// rows — a table implies static reference data, a card grid implies "these
// are live things you're operating." Status accent reuses statusTone() so
// this never drifts from StatusBadge's own tone mapping.
export function ResourceCardGrid<T>({
  items,
  keyField,
  status,
  title,
  meta,
  actions,
  emptyTitle = "Nothing here yet",
  emptyDetail,
}: {
  items: T[];
  keyField: (item: T) => string;
  status: (item: T) => string;
  title: (item: T) => ReactNode;
  meta?: (item: T) => ReactNode;
  actions?: (item: T) => ReactNode;
  emptyTitle?: string;
  emptyDetail?: string;
}) {
  if (items.length === 0) {
    return <EmptyState title={emptyTitle} detail={emptyDetail} />;
  }
  return (
    <div className="resource-card-grid">
      {items.map((item) => {
        const tone = statusTone(status(item));
        return (
          <div key={keyField(item)} className={`resource-card resource-card-${tone}`}>
            <div className="resource-card-header">
              <span className="resource-card-title">{title(item)}</span>
              <StatusBadge status={status(item)} />
            </div>
            {meta ? <div className="resource-card-meta">{meta(item)}</div> : null}
            {actions ? <div className="resource-card-actions">{actions(item)}</div> : null}
          </div>
        );
      })}
    </div>
  );
}
