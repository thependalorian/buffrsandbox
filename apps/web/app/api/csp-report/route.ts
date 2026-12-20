import { createLogger } from "@buffrsandbox/telemetry/src/logger";

export const dynamic = "force-dynamic";

const logger = createLogger("console");
const MAX_BYTES = 16 * 1024;
const FIELDS = ["document-uri", "violated-directive", "effective-directive", "blocked-uri", "source-file", "line-number", "disposition"] as const;

/** Keep only the plain fields of a report, each cut short, so a report cannot be used to write arbitrary text into the log. */
function plain(report: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of FIELDS) {
    const value = report[key];
    if (typeof value === "string" || typeof value === "number") out[key] = String(value).slice(0, 300);
  }
  return out;
}

/**
 * Collector for Content-Security-Policy violation reports (`report-uri` and the Reporting API). It writes one log line per report through the
 * logger and answers 204. It stores nothing and trusts nothing in the body beyond a short allowlist of fields.
 */
export async function POST(request: Request) {
  const text = await request.text();
  if (text.length > MAX_BYTES) return new Response(null, { status: 413 });
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return new Response(null, { status: 400 });
  }
  const reports = Array.isArray(body) ? body.map((r) => (r as { body?: unknown })?.body) : [(body as { "csp-report"?: unknown })?.["csp-report"]];
  for (const r of reports.slice(0, 10)) {
    if (r && typeof r === "object") logger.warn("csp violation", plain(r as Record<string, unknown>));
  }
  return new Response(null, { status: 204 });
}
