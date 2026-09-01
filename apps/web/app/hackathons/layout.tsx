import { HqNav } from "../../features/hackathon/components/shared/HqNav";
import { AccessibilityProvider } from "../../features/hackathon/components/shared/AccessibilityProvider";

// Buffr HQ is a separate platform, not a Buffr Sandbox feature
// (docs/marketing.md sec. 6.4: "not nested under /sandbox, not a Buffr
// Sandbox feature, and not described as running on Sandbox infrastructure").
// It gets its own minimal top bar instead of AppShell's sidebar + demo-persona
// switcher (see app/layout.tsx and app/(console)/layout.tsx) — no persona
// chrome, just a small way back to the sandbox console. Every route under
// app/hackathons/ shares this layout, so nav/a11y wrapping lives here once.
export default function HackathonsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="hq-shell">
      <AccessibilityProvider>
        <HqNav />
        <div className="hq-main" id="hq-main-content">{children}</div>
      </AccessibilityProvider>
    </div>
  );
}
