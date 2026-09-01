import { AppShell } from "../../components/AppShell";

// Wraps every sandbox-console route (audit, data, economics, ...) with the
// sidebar shell and demo-persona switcher. /hackathons (Buffr HQ) lives
// outside this route group deliberately — see app/layout.tsx.
export default function ConsoleLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppShell>{children}</AppShell>;
}
