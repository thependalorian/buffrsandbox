const path = require("path");

const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'" + (process.env.NODE_ENV === "production" ? "" : " 'unsafe-eval'"),
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "img-src 'self' data: blob:",
  "media-src 'self' https:",
  "connect-src 'self'",
  "frame-src 'none'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self' mailto:",
  "object-src 'none'",
].join("; ");

/** Hand-written security headers, same set as apps/web (docs/SECURITY.md section 11). */
const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Resource-Policy", value: "same-site" },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Own build output for verification runs so a running server on the default directory is not overwritten.
  distDir: process.env.MARKETING_DIST_DIR || ".next",
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  images: {
    unoptimized: true,
  },
  outputFileTracingRoot: path.join(__dirname, "../.."),
  /** Retired routes keep working: each moved into a section of a kept page. */
  async redirects() {
    // Path-only destinations: Next.js does not emit a reliable 308 Location with a #fragment.
    // In-app links still use the section ids (#data, #eligibility, #banks, …).
    return [
      { source: "/workspaces", destination: "/sandbox/workspaces", permanent: true },
      { source: "/who-its-for", destination: "/for/innovators", permanent: true },
      { source: "/sandbox/data", destination: "/sandbox", permanent: true },
      { source: "/sandbox/open-banking", destination: "/sandbox", permanent: true },
      { source: "/sandbox/payments", destination: "/sandbox", permanent: true },
      { source: "/eligibility", destination: "/how-it-works", permanent: true },
      { source: "/for/institutions", destination: "/for/innovators", permanent: true },
      { source: "/for/vendors", destination: "/for/innovators", permanent: true },
      { source: "/partners", destination: "/for/supervisors", permanent: true },
    ];
  },
};
module.exports = nextConfig;
