// Custom-layout batch 1 (docs/ux-audit-method.md Part 12/13): a returning
// user's real question on the console home page is "where do I go and what
// needs attention," not just navigation — a compact live status strip
// answers the second half directly, above the fold, instead of leaving
// service health buried on the NPS console page alone.
export function StatusStrip({
  items,
}: {
  items: Array<{ label: string; ok: boolean | null }>;
}) {
  return (
    <div className="status-strip" role="status" aria-label="Platform pulse">
      {items.map((item) => (
        <span
          key={item.label}
          className={`status-strip-item status-strip-${item.ok === null ? "unknown" : item.ok ? "ok" : "bad"}`}
        >
          <span className="status-strip-dot" aria-hidden="true" />
          {item.label}
        </span>
      ))}
    </div>
  );
}
