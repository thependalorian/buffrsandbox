import type { Metadata } from "next";
import { ApiProvider } from "../lib/api";
import "./globals.css";

// Every page renders per request: middleware.ts puts a fresh nonce in the Content-Security-Policy (gap G-080).
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: "buffr sandbox",
    template: "%s · buffr sandbox",
  },
  description: "Digital sandbox app for banks, innovators, and regulators",
  robots: { index: false, follow: false },
};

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
