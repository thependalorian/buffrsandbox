import type { MetadataRoute } from "next";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://sandbox.buffr.ai";

const ROUTES = [
  "",
  "/how-it-works",
  "/eligibility",
  "/apply",
  "/sandbox",
  "/sandbox/marketplace",
  "/sandbox/digital",
  "/sandbox/data",
  "/sandbox/observation",
  "/reglens",
  "/open-banking",
  "/for/banks",
  "/for/innovators",
  "/for/regulators",
  "/for/vendors",
  "/partners",
  "/resources",
  "/news",
  "/success-stories",
  "/privacy",
  "/terms",
];

export default function sitemap(): MetadataRoute.Sitemap {
  return ROUTES.map((route) => ({
    url: `${SITE_URL}${route}`,
    lastModified: new Date(),
  }));
}
