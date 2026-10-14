import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "../components/SiteChrome";
import { CookieConsent } from "../components/CookieConsent";
import "./globals.css";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://sandbox.buffr.ai";
const DESCRIPTION =
  "Namibia’s shared digital sandbox for banks, innovators, and the Bank of Namibia, NAMFISA, and the Communications Regulatory Authority of Namibia. Synthetic rails, Observation Deck, Buffr RegLens, governed workspaces.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "buffr sandbox",
    template: "%s · buffr sandbox",
  },
  description: DESCRIPTION,
  openGraph: {
    title: "buffr sandbox",
    description: DESCRIPTION,
    url: SITE_URL,
    siteName: "buffr sandbox",
    images: ["/brand/logo-buffr-sandbox.png"],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "buffr sandbox",
    description: DESCRIPTION,
    images: ["/brand/logo-buffr-sandbox.png"],
  },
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
        <CookieConsent />
      </body>
    </html>
  );
}
