import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://sandbox.buffr.ai"),
  title: {
    default: "Buffr Sandbox",
    template: "%s | Buffr Sandbox",
  },
  description:
    "Explore a shared technical sandbox for synthetic data, simulated payments and reviewable evidence in Namibia.",
  openGraph: {
    title: "Buffr Sandbox",
    description: "Test ideas. Build evidence.",
    type: "website",
    images: [
      {
        url: "/brand/buffr-wordmark.png",
        alt: "Buffr Sandbox",
      },
    ],
  },
  twitter: {
    card: "summary",
    images: ["/brand/buffr-wordmark.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
