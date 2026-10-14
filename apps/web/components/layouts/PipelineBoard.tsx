import type { ReactNode } from "react";

// Custom-layout batch 1 (docs/ux-audit-method.md): for a process moving
// through named stages (lifecycle applications), a stage-column board
// matches the real job — "where is this in the process" — more directly
// than a flat list-plus-detail split ever could. Any item whose status
// doesn't match a named column lands in a trailing "Other" column instead
// of silently vanishing.
export function PipelineBoard<T>({
  items,
  keyField,
  status,
  columns,
  title,
  meta,
  selected,
  onSelect,
}: {
  items: T[];
  keyField: (item: T) => string;
  status: (item: T) => string;
  columns: string[];
  title: (item: T) => ReactNode;
  meta?: (item: T) => ReactNode;
  selected?: (item: T) => boolean;
  onSelect?: (item: T) => void;
}) {
  const known = new Set(columns);
  const other = items.filter((item) => !known.has(status(item)));
  const allColumns = other.length > 0 ? [...columns, "Other"] : columns;

  return (
    <div className="pipeline-board">
      {allColumns.map((col) => {
        const colItems = col === "Other" ? other : items.filter((item) => status(item) === col);
        return (
          <div key={col} className="pipeline-column">
            <div className="pipeline-column-header">
              <span>{col}</span>
              <span className="pipeline-column-count">{colItems.length}</span>
            </div>
            <div className="pipeline-column-body">
              {colItems.length === 0 ? (
                <p className="pipeline-column-empty">—</p>
              ) : (
                colItems.map((item) => (
                  <button
                    key={keyField(item)}
                    type="button"
                    className={`pipeline-card${selected?.(item) ? " pipeline-card-selected" : ""}`}
                    onClick={() => onSelect?.(item)}
                  >
                    <span className="pipeline-card-title">{title(item)}</span>
                    {meta ? <span className="pipeline-card-meta">{meta(item)}</span> : null}
                  </button>
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
