import { AsyncLocalStorage } from "node:async_hooks";
import { randomUUID } from "node:crypto";
import { securityHeadersMiddleware } from "./security-headers.js";

/** Request identifier of the request being handled, so outbound calls and logs carry the same one. */
const store = new AsyncLocalStorage<{ requestId: string }>();
const SAFE_ID = /^[A-Za-z0-9._-]{8,64}$/;

/** The request id of the call being handled, or undefined outside a request. */
export function currentRequestId(): string | undefined {
  return store.getStore()?.requestId;
}

/**
 * Express middleware: take `x-request-id` from the caller when it is well formed (never an arbitrary
 * string, which could carry log-injection text), otherwise generate one. Echoed on the response and
 * available to `serviceFetch` for the life of the request.
 */
export function requestIdMiddleware() {
  return (
    req: { headers: Record<string, string | string[] | undefined> },
    res: { setHeader?: (name: string, value: string) => unknown },
    next: (err?: unknown) => void,
  ) => {
    const incoming = req.headers["x-request-id"];
    const candidate = Array.isArray(incoming) ? incoming[0] : incoming;
    const requestId = candidate && SAFE_ID.test(candidate) ? candidate : randomUUID();
    req.headers["x-request-id"] = requestId;
    if (typeof res.setHeader === "function") res.setHeader("x-request-id", requestId);
    store.run({ requestId }, next);
  };
}

type EdgeApp = {
  use: (fn: (req: { path?: string; method?: string }, res: { status: (c: number) => { json: (b: unknown) => unknown } }, next: (e?: unknown) => void) => void) => unknown;
  enableShutdownHooks: () => unknown;
};
let edgeDraining = false;

/** For a service with no database of its own (the gateway, the deck proxy): request id, a readiness answer that goes 503 while draining, and graceful shutdown. */
export function hardenEdgeService(app: EdgeApp): void {
  app.use(requestIdMiddleware() as never);
  app.use(securityHeadersMiddleware() as never);
  app.use((req, res, next) => {
    if (req.path !== "/ready" || (req.method || "GET") !== "GET") return next();
    if (edgeDraining) { res.status(503).json({ status: "draining" }); return; }
    res.status(200).json({ status: "ready" });
  });
  app.enableShutdownHooks();
  for (const sig of ["SIGTERM", "SIGINT"] as const) process.once(sig, () => { edgeDraining = true; });
}
