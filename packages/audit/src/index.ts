import { ServiceUnavailableException } from "@nestjs/common";
import { serviceFetch } from "@buffrsandbox/auth";

/**
 * Client for audit-service, the only writer of the audit trail.
 *
 * `recordAuditEvent` resolves once audit-service has stored the event and throws a 503
 * (`audit_unavailable`) when it has not: an action that must be audited does not happen unaudited.
 * Callers therefore record the event BEFORE they change state, so a refusal leaves nothing half done.
 */
export type AuditEvent = {
  orgId: string;
  eventType: string;
  resourceType: string;
  resourceId: string;
  payload?: Record<string, unknown>;
  /** The authenticated user the message is attributed to (ETA s32); omitted for a system action. */
  actorUserId?: string;
  /** Defaults to UPSTREAM_AUDIT, then the local audit-service port. */
  upstream?: string;
};

/** Store one audit event through audit-service before the caller changes state. Throws a 503 (`audit_unavailable`) when the event is not stored. */
export async function recordAuditEvent(e: AuditEvent): Promise<void> {
  const upstream = e.upstream ?? process.env.UPSTREAM_AUDIT ?? "http://127.0.0.1:3012";
  let ok = false;
  let status = 0;
  try {
    const r = await serviceFetch(`${upstream}/events`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-org-id": e.orgId },
      body: JSON.stringify({ event_type: e.eventType, resource_type: e.resourceType, resource_id: e.resourceId, payload: e.payload ?? {}, ...(e.actorUserId ? { actor_user_id: e.actorUserId } : {}) }),
    });
    ok = r.ok;
    status = r.status;
  } catch {
    ok = false;
  }
  if (!ok) throw new ServiceUnavailableException({ error: "audit_unavailable", detail: status ? `audit-service answered ${status}` : "audit-service unreachable" });
}
