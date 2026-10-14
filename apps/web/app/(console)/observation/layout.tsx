// Custom-layout batch 1 (docs/ux-audit-method.md Part 12/13): Observation
// Deck is a regulator's persistent-monitoring page (SignalRail), not a
// generic tabbed CRUD page — this layout gives it a dedicated frame class
// so the rail's own spacing (`.page-frame-signals` in globals.css) is
// scoped to this route. `page.tsx` stays focused on data fetching and
// state; this owns the page's structural frame.
export default function ObservationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="page-frame page-frame-signals">{children}</div>;
}
