import { requestIdMiddleware } from "@buffrsandbox/auth";
import { getPool, closePool } from "./pool.js";
import { evidenceInterceptor } from "./evidence.js";
import { idempotencyInterceptor } from "./idempotency.js";
import { metricsMiddleware } from "./metrics.js";

type Req = { path?: string; method?: string };
type Res = { status: (code: number) => { json: (body: unknown) => unknown } };

/** Minimal shape of the Nest application used here, so this package does not depend on Nest. */
type App = {
  use: (fn: (req: Req, res: Res, next: (err?: unknown) => void) => void) => unknown;
  enableShutdownHooks: () => unknown;
  useGlobalInterceptors: (...interceptors: never[]) => unknown;
  getHttpServer?: () => { on?: (event: string, cb: () => void) => unknown } | undefined;
};

let shuttingDown = false;
/** True once the process has been told to stop and is draining; readiness answers not ready from then on. */
export const isShuttingDown = () => shuttingDown;

/**
 * Readiness, answered before authentication: ready only when the process is not draining and the database
 * answers. Health stays a cheap liveness answer (the process runs); readiness is what a balancer or an
 * orchestrator uses to decide whether to send traffic, so a database blip stops traffic without restarting.
 */
export function readinessMiddleware() {
  return (req: Req, res: Res, next: (err?: unknown) => void) => {
    if (req.path !== "/ready" || (req.method || "GET") !== "GET") return next();
    if (shuttingDown) { res.status(503).json({ status: "draining" }); return; }
    getPool()
      .query("SELECT 1")
      .then(() => res.status(200).json({ status: "ready" }))
      .catch(() => res.status(503).json({ status: "database_unavailable" }));
  };
}

/**
 * Call once per service after the application is built and before `listen`: adds the readiness route and, on
 * SIGTERM or SIGINT, stops taking new work, lets in-flight requests finish and closes the database pool.
 */
export function hardenService(app: App, service = process.env.SERVICE_NAME ?? "service"): void {
  app.use(requestIdMiddleware() as never);
  app.use(readinessMiddleware());
  app.use(metricsMiddleware(service) as never);
  app.useGlobalInterceptors(evidenceInterceptor(service) as never, idempotencyInterceptor(service) as never);
  app.enableShutdownHooks();
  for (const sig of ["SIGTERM", "SIGINT"] as const) {
    process.once(sig, () => {
      shuttingDown = true;
      // In-flight requests complete through Nest's own shutdown; the pool closes after a short drain.
      setTimeout(() => { void closePool(); }, 5_000).unref();
    });
  }
}
