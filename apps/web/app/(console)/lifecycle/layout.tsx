// Custom-layout batch 1 (docs/ux-audit-method.md Part 12/13): Lifecycle is
// a process-through-stages page (the PipelineBoard), not a plain
// list-plus-detail page — this layout gives it a dedicated frame class
// (`.page-frame-pipeline` in globals.css) so the board's own spacing is
// scoped to this route. `page.tsx` stays focused on data fetching and
// state; this owns the page's structural frame.
export default function LifecycleLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="page-frame page-frame-pipeline">{children}</div>;
}
