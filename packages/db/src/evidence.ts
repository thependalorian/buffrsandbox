import { createHash, randomUUID } from "node:crypto";
import { recordAuditEvent } from "@buffrsandbox/audit";
import { PLATFORM_OPERATOR_ORG_ID } from "./constants.js";

type Http = { getRequest: () => any };
type Ctx = { switchToHttp: () => Http };
type Next = { handle: () => unknown };

const WRITES = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * Evidence for every electronic message a service accepts (Electronic Transactions Act 4 of 2019): s21(1)(a) a reliable assurance the
 * record is unaltered (the body hash, in a hash-chained trail), s24(1)(c) origin, destination and the time first received, s25(3)(c)
 * the originator identified, s29 the time of receipt, s32 attribution to the authenticated user. The body is hashed, never stored.
 * It runs after authentication and before the handler, and fails closed: when the audit trail is unavailable the action does not happen
 * (recordAuditEvent throws 503 audit_unavailable). audit-service is the store itself and is not wrapped.
 */
export function evidenceInterceptor(service: string) {
  return {
    async intercept(context: Ctx, next: Next): Promise<unknown> {
      const req = context.switchToHttp().getRequest();
      if (!WRITES.has(req.method) || service === "audit-service") return next.handle();
      const org = String(req.headers?.["x-org-id"] || "") || PLATFORM_OPERATOR_ORG_ID;
      const user = String(req.headers?.["x-user-id"] || "");
      await recordAuditEvent({
        orgId: org,
        eventType: "DATA_MESSAGE_RECEIVED",
        resourceType: "http_route",
        resourceId: String(req.headers?.["x-request-id"] || randomUUID()),
        actorUserId: /^[0-9a-f-]{36}$/i.test(user) ? user : undefined,
        payload: {
          service,
          method: req.method,
          route: String(req.route?.path ?? req.path).slice(0, 200),
          auth_mode: String(req.headers?.["x-auth-trust-mode"] || "none"),
          body_sha256: createHash("sha256").update(JSON.stringify(req.body ?? null)).digest("hex"),
          received_at: new Date().toISOString(),
        },
      });
      return next.handle();
    },
  };
}
