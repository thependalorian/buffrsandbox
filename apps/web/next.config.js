const path = require("path");

const dev = process.env.NODE_ENV !== "production";

function origin(raw) {
  try {
    return new URL(raw).origin;
  } catch {
    return null;
  }
}

/**
 * Origins the workspace pane may frame (code-server, ttyd, JupyterLab through workspace-ingress-service).
 * Production: https origins from WORKSPACE_FRAME_ORIGINS (comma separated), usually the single-label wildcard
 * of the workspace app domain, https://*.<app domain>. Development: loopback and *.localhost on any port.
 * Never a bare wildcard.
 */
// Production keeps https origins only. The same list goes to the browser so URL validation and the policy cannot differ.
const configuredFrameOrigins = (process.env.WORKSPACE_FRAME_ORIGINS || "")
  .split(",")
  .map((o) => origin(o.trim()))
  .filter(Boolean)
  // An explicitly listed loopback http origin (*.localhost) stays allowed for a local production build.
  .filter((o) => dev || o.startsWith("https://") || /^http:\/\/(\*\.)?([a-z0-9-]+\.)*localhost(:\d+)?$/.test(o));
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Resource-Policy", value: "same-site" },
  // Sent on http too; browsers ignore it there, and a TLS-terminating proxy makes it effective.
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // The container image sets NEXT_OUTPUT=standalone; `next start` in development and in the browser tests is unaffected.
  ...(process.env.NEXT_OUTPUT === "standalone" ? { output: "standalone" } : {}),
  env: { NEXT_PUBLIC_WORKSPACE_FRAME_ORIGINS: configuredFrameOrigins.join(",") },
  poweredByHeader: false,
  // The accessibility guard builds a demo-flag copy into its own folder so page content is audited behind the sign-in gate.
  distDir: process.env.WEB_DIST_DIR || ".next",
  transpilePackages: ["@buffrsandbox/ui", "@buffrsandbox/telemetry"],
  images: {
    unoptimized: true,
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // Stray lockfiles in parent directories (outside this monorepo) make Next
  // misdetect the workspace root, which breaks `next build`'s page-data
  // collection step (PageNotFoundError for real, existing pages). Pin it.
  outputFileTracingRoot: path.join(__dirname, "../.."),
};
module.exports = nextConfig;
