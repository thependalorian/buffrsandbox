import pg from "pg";
import { loadRepoEnvFile } from "./env-file.js";

let pool: pg.Pool | undefined;

/**
 * Return the process-wide connection pool, resolving `DATABASE_URL` from the
 * repository env file (`.env.local` over `.env`) when the variable is unset.
 *
 * Falls back to the docker-compose default (`buffr@localhost:5432/buffrsandbox`)
 * when no env file provides one. Creates at most one pool per process.
 * Throws in production when `DATABASE_URL` is unset, so the default is never used there.
 * Other errors surface from the first query, not from this call.
 */
export function getPool(): pg.Pool {
  if (!pool) {
    loadRepoEnvFile();
    if (!process.env.DATABASE_URL && process.env.NODE_ENV === "production") {
      throw new Error("DATABASE_URL must be set in production");
    }
    const connectionString =
      process.env.DATABASE_URL ??
      "postgres://buffr:buffr@localhost:5432/buffrsandbox";
    pool = new pg.Pool({ connectionString });
  }
  return pool;
}
