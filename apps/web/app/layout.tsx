import type { Metadata } from "next";
import { ApiProvider } from "../lib/api";
import { AppShell } from "../components/AppShell";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "buffr sandbox",
    template: "%s · buffr sandbox",
  },
  description: "Digital sandbox app for banks, fintechs, and regulators",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <ApiProvider>
          <AppShell>{children}</AppShell>
        </ApiProvider>
      </body>
    </html>
  );
}
