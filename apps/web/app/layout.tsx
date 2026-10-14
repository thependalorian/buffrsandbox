import type { Metadata } from "next";
import { ApiProvider } from "../lib/api";
import "./globals.css";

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
