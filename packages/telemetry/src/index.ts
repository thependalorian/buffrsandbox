import { randomUUID } from "node:crypto";
import { getPool, PLATFORM_OPERATOR_ORG_ID } from "@buffrsandbox/db";

export type TraceMiddlewareOpts = {
  /** When true, first path segment after / is stored as institution_code (bank-simulator). */
  institutionFromPath?: boolean;
};

/**
 * Shared Observation Deck per-request telemetry (api_request_traces).
 * Append-only multi-writer table — documented exception in naming-conventions.
 * Fire-and-forget: a trace-write failure must never break the request.
 */
export function createTraceMiddleware(
  serviceName: string,
  opts?: TraceMiddlewareOpts,
) {
  return (
    req: {
      headers: Record<string, string | string[] | undefined>;
      method?: string;
      path?: string;
    },
    res: { statusCode?: number; on: (event: string, cb: () => void) => void },
    next: (err?: unknown) => void,
  ) => {
    const start = Date.now();
    res.on("finish", () => {
      const institutionCode = opts?.institutionFromPath
        ? (req.path || "").split("/").filter(Boolean)[0] || null
        : null;
      const params: unknown[] = [
        randomUUID(),
        String(req.headers["x-org-id"] || PLATFORM_OPERATOR_ORG_ID),
        serviceName,
        req.method || "GET",
        req.path || "/",
        res.statusCode || 0,
        Date.now() - start,
      ];
      const sql = opts?.institutionFromPath
        ? `INSERT INTO api_request_traces (id, org_id, service, method, path, status_code, duration_ms, institution_code)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`
        : `INSERT INTO api_request_traces (id, org_id, service, method, path, status_code, duration_ms)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`;
      if (opts?.institutionFromPath) params.push(institutionCode);
      getPool()
        .query(sql, params)
        .catch(() => {});
    });
    next();
  };
}

export { createLogger } from "./logger";
export type { LogFields, Logger } from "./logger";
