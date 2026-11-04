import { randomUUID } from "node:crypto";
import { getPool } from "./pool.js";

type Queryable = { query: (sql: string, params: unknown[]) => Promise<unknown> };

const IDENTIFIER = /^[a-z][a-z0-9_]*$/;

export type StatusLogEntry = {
  orgId: string;
  entityId: string;
  oldStatus: string | null;
  newStatus: string;
  reason: string;
  changedByUserId?: string | null;
};

/**
 * Appends one row to a `_status_log` table: the only write a status log ever receives (logs are immutable; a correction is a new row).
 * The log and entity-column names are identifiers a service writes as literals, never user input, and are checked here before they reach SQL.
 */
export async function appendStatusLog(log: string, entityColumn: string, e: StatusLogEntry, db: Queryable = getPool() as unknown as Queryable): Promise<void> {
  if (!IDENTIFIER.test(log) || !IDENTIFIER.test(entityColumn)) throw new Error("appendStatusLog: log and entity column must be plain identifiers");
  const by = e.changedByUserId !== undefined;
  await db.query(
    `INSERT INTO ${log} (status_log_id, org_id, ${entityColumn}, old_status, new_status, reason${by ? ", changed_by_user_id" : ""}) VALUES ($1, $2, $3, $4, $5, $6${by ? ", $7" : ""})`,
    by ? [randomUUID(), e.orgId, e.entityId, e.oldStatus, e.newStatus, e.reason, e.changedByUserId] : [randomUUID(), e.orgId, e.entityId, e.oldStatus, e.newStatus, e.reason],
  );
}
