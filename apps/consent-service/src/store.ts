import { recordAuditEvent } from '@buffrsandbox/audit';
import { getPool } from '@buffrsandbox/db';
import { randomUUID } from 'node:crypto';

/** Fail-closed audit: the caller changes status only after this resolves. */
export async function logAuditEvent(orgId: string, resourceId: string, payload: Record<string, unknown>) {
  await recordAuditEvent({ orgId, eventType: 'CONSENT_STATUS_CHANGE', resourceType: 'consent_record', resourceId, payload });
}

export async function writeStatusLog(
  orgId: string,
  consentId: string,
  oldStatus: string | null,
  newStatus: string,
  reason: string,
  changedByUserId: string | null = null,
) {
  await getPool().query(
    `INSERT INTO consent_status_log
       (status_log_id, org_id, consent_id, old_status, new_status, reason, changed_by_user_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [randomUUID(), orgId, consentId, oldStatus, newStatus, reason, changedByUserId],
  );
}
