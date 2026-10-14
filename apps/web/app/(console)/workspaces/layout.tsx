// Custom-layout batch 1 (docs/ux-audit-method.md Part 12/13): Workspaces
// is a fleet-of-live-resources page, not a plain CRUD table page — this
// layout gives it a dedicated frame class so its own CSS (the status-card
// grid, `.page-frame-fleet` in globals.css) is scoped to this route without
// leaking into the rest of the console. `page.tsx` stays focused on data
// fetching and state; this owns the page's structural frame.
export default function WorkspacesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="page-frame page-frame-fleet">{children}</div>;
}
