import type { Metadata } from "next";
import { ApiProvider } from "../lib/api";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "buffr sandbox",
    template: "%s · buffr sandbox",
  },
  description: "Digital sandbox app for banks, fintechs, and regulators",
};

// ApiProvider stays here (it manages persona/auth state independent of the
// sidebar UI, and Buffr HQ needs fetchApi/userId/role too) — but AppShell
// (the sandbox console's sidebar + demo-persona switcher) is NOT here. It
// moved to app/(console)/layout.tsx, wrapping every sandbox-console route
// except /hackathons. Buffr HQ is a separate platform (docs/marketing.md
// sec. 6.4: "not nested under /sandbox, not a Buffr Sandbox feature"), so it
// gets its own minimal layout (app/hackathons/layout.tsx) instead of
// inheriting the sandbox's demo-persona chrome.
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <ApiProvider>{children}</ApiProvider>
      </body>
    </html>
  );
}
