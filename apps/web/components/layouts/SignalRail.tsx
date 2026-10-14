import type { ReactNode } from "react";

// Custom-layout batch 1 (docs/ux-audit-method.md Part 12/13): a regulator's
// daily-monitoring job ("which of my watched signals needs attention right
// now") matches a persistent signal rail + detail canvas more directly than
// a horizontal tab bar — the rail stays visible so a badge count (findings,
// directives) is visible without switching away from whatever's currently
// open, unlike tabs where the other tabs' state is invisible until clicked.
export function SignalRail({
  items,
  value,
  onChange,
  children,
}: {
  items: Array<{ id: string; label: string; badge?: ReactNode }>;
  value: string;
  onChange: (id: string) => void;
  children: ReactNode;
}) {
  return (
    <div className="signal-rail-layout">
      <nav className="signal-rail" aria-label="Watched signals">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`signal-rail-item${item.id === value ? " signal-rail-item-active" : ""}`}
            onClick={() => onChange(item.id)}
            aria-current={item.id === value ? "true" : undefined}
          >
            <span>{item.label}</span>
            {item.badge != null ? <span className="signal-rail-badge">{item.badge}</span> : null}
          </button>
        ))}
      </nav>
      <div className="signal-canvas">{children}</div>
    </div>
  );
}
