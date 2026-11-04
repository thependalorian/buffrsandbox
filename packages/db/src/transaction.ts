import type { PoolClient } from "pg";
import { getPool } from "./pool.js";

/** Runs `work` on one connection inside BEGIN and COMMIT, rolls back and rethrows on any error, and always releases the connection. */
export async function inTransaction<T>(work: (db: PoolClient) => Promise<T>): Promise<T> {
  const db = await getPool().connect();
  try {
    await db.query("BEGIN");
    const out = await work(db);
    await db.query("COMMIT");
    return out;
  } catch (e) {
    await db.query("ROLLBACK");
    throw e;
  } finally {
    db.release();
  }
}
