import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "../components/SiteChrome";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "buffr sandbox",
    template: "%s · buffr sandbox",
  },
  description:
    "Namibia’s shared digital sandbox for banks, fintechs, and the Bank of Namibia, NAMFISA, and the Communications Regulatory Authority of Namibia. Synthetic rails, Observation Deck, Buffr RegLens, governed workspaces.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <SiteHeader />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
